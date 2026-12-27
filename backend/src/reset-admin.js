import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password || password.length < 12) {
  console.error("Définis ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) dans backend/.env.");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, 'admin')
     ON CONFLICT (email)
     DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'admin'
     RETURNING email`,
    [email, passwordHash]
  );

  console.log(`Compte administrateur prêt : ${result.rows[0].email}`);
} catch (error) {
  console.error("Échec de la réinitialisation :", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}