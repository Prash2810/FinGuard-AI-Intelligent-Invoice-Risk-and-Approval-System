import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../db.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function applySchema() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = await fs.readFile(schemaPath, "utf8");
  await pool.query(sql);
  console.log("Applied PostgreSQL schema from server/db/schema.sql.");
}

applySchema()
  .catch((error) => {
    console.error("Failed to apply schema:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
