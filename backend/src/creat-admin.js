import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password || password.length < 12) {
  console.error("Il faut définir ADMIN_EMAIL et ADMIN_PASSWORD (12 caractères minimum) dans backend/.env.");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

try {
  const passwordHash = await bcrypt.hash(password, 12);
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, role)
     VALUES ($1, $2, 'admin')
     ON CONFLICT (email) DO NOTHING
     RETURNING id, email, role`,
    [email, passwordHash]
  );

  if (result.rowCount === 0) {
    console.error("Ce compte existe déjà. Aucun changement effectué.");
    process.exitCode = 1;
  } else {
    console.log(`Compte administrateur créé : ${result.rows[0].email}`);
  }
} catch (error) {
  console.error("Échec de la création du compte administrateur.", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}