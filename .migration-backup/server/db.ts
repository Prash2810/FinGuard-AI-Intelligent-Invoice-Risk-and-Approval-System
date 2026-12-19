import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Ensure the Replit PostgreSQL database is provisioned."
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function checkDatabaseHealth(): Promise<boolean> {
  const result = await pool.query("SELECT 1 AS ok");
  return result.rows[0]?.ok === 1;
}
