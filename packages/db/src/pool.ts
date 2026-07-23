import pg from "pg";

// bigint / numeric come back from pg as strings already for NUMERIC, but the
// pg driver parses INT8 (bigserial) as string too — good, we keep them strings.
// Force NUMERIC (OID 1700) to stay a string so uint256 values never lose
// precision through JS number coercion.
pg.types.setTypeParser(1700, (v) => v);

let pool: pg.Pool | null = null;

export function getPool(connectionString?: string): pg.Pool {
  if (pool) return pool;

  const url =
    connectionString ??
    process.env.DATABASE_URL ??
    "postgres://warptrace:warptrace@localhost:5432/warptrace";

  pool = new pg.Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  pool.on("error", (err) => {
    // A pooled client errored while idle; log and let pg recycle it.
    console.error("[db] idle client error:", err.message);
  });

  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export type Queryable = Pick<pg.Pool, "query">;
