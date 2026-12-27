import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { Pool } from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL manque dans backend/.env");
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET doit contenir au moins 32 caractères dans backend/.env");
}

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET;

const allowedOrigins = (process.env.FRONTEND_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Origine non autorisée"));
    }
  },
}));
app.use(express.json({ limit: "20kb" }));

const wrap = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const requestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const requestSchema = z.object({
  type: z.enum(["flight", "hotel", "contact"]),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(5).max(30),
  details: z.record(z.unknown()).default({}),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const auth = (req, res, next) => {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return res.status(401).json({ error: "Connexion requise." });
  }

  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    return res.status(401).json({ error: "Session invalide ou expirée." });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Accès réservé à l’administrateur." });
  }
  next();
};

app.get("/api/health", wrap(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true, database: "connected" });
}));

app.post("/api/requests", requestLimiter, wrap(async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Vérifie les champs du formulaire.",
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const data = parsed.data;
  const db = await pool.connect();

  try {
    await db.query("BEGIN");

    const clientResult = await db.query(
      `INSERT INTO clients (full_name, email, phone)
       VALUES ($1, $2, $3)
       ON CONFLICT (email)
       DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone
       RETURNING id`,
      [data.fullName, data.email.toLowerCase(), data.phone]
    );

    const requestResult = await db.query(
      `INSERT INTO requests (client_id, request_type, details)
       VALUES ($1, $2, $3)
       RETURNING id, status, created_at`,
      [clientResult.rows[0].id, data.type, JSON.stringify(data.details)]
    );

    await db.query("COMMIT");
    res.status(201).json({
      message: "Demande enregistrée.",
      request: requestResult.rows[0],
    });
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}));

app.post("/api/auth/login", loginLimiter, wrap(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: "E-mail ou mot de passe invalide." });
  }

  const result = await pool.query(
    "SELECT id, email, password_hash, role FROM users WHERE email = $1",
    [parsed.data.email.toLowerCase()]
  );

  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return res.status(401).json({ error: "E-mail ou mot de passe invalide." });
  }

  const token = jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
  });
}));

app.get("/api/admin/requests", auth, wrap(async (_req, res) => {
  const result = await pool.query(
    `SELECT r.id, r.request_type, r.status, r.details, r.created_at,
            c.full_name, c.email, c.phone, u.email AS assigned_agent
     FROM requests r
     JOIN clients c ON c.id = r.client_id
     LEFT JOIN users u ON u.id = r.assigned_to
     ORDER BY r.created_at DESC
     LIMIT 100`
  );

  res.json({ requests: result.rows });
}));

app.patch("/api/admin/requests/:id/status", auth, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const statusSchema = z.object({
    status: z.enum(["new", "processing", "quote_sent", "confirmed", "cancelled"]),
  });
  const parsed = statusSchema.safeParse(req.body);

  if (!Number.isInteger(id) || id < 1 || !parsed.success) {
    return res.status(400).json({ error: "Identifiant ou statut invalide." });
  }

  const result = await pool.query(
    `UPDATE requests
     SET status = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, status, updated_at`,
    [parsed.data.status, id]
  );

  if (result.rowCount === 0) {
    return res.status(404).json({ error: "Demande introuvable." });
  }

  res.json({ request: result.rows[0] });
}));

app.post("/api/admin/users", auth, adminOnly, wrap(async (req, res) => {
  const userSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(12),
    role: z.enum(["admin", "agent"]),
  });
  const parsed = userSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: "Vérifie l’e-mail, le mot de passe et le rôle." });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, $3)
     RETURNING id, email, role, created_at`,
    [parsed.data.email.toLowerCase(), passwordHash, parsed.data.role]
  );

  res.status(201).json({ user: result.rows[0] });
}));

app.use((_req, res) => {
  res.status(404).json({ error: "Route API introuvable." });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Erreur interne du serveur." });
});

app.listen(port, () => {
  console.log(`API Eré-Tour disponible sur http://localhost:${port}`);
});