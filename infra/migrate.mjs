#!/usr/bin/env node
// WarpTrace migration runner.
// Applies infra/migrations/*.sql in filename order, once each, inside a
// transaction. Tracks applied files in a _migrations table. Raw SQL by design
// (no ORM) — matches the db:migrate script contract in package.json.

import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, "migrations");

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://warptrace:warptrace@localhost:5432/warptrace";

async function main() {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename   TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    const applied = new Set(
      (await client.query("SELECT filename FROM _migrations")).rows.map(
        (r) => r.filename,
      ),
    );

    const files = (await readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    let ran = 0;
    for (const file of files) {
      if (applied.has(file)) continue;

      const sql = await readFile(join(MIGRATIONS_DIR, file), "utf8");
      process.stdout.write(`→ applying ${file} ... `);

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO _migrations (filename) VALUES ($1)", [
          file,
        ]);
        await client.query("COMMIT");
        console.log("done");
        ran++;
      } catch (err) {
        await client.query("ROLLBACK");
        console.log("FAILED");
        throw err;
      }
    }

    console.log(
      ran === 0 ? "✓ database already up to date" : `✓ applied ${ran} migration(s)`,
    );
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("migration error:", err.message);
  process.exit(1);
});
