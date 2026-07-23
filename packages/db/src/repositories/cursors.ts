import type { Queryable } from "../pool.js";

// Per-chain indexer sync progress. last_indexed_block is the highest block whose
// logs have been fully ingested for that chain.

export async function getCursor(
  db: Queryable,
  chainId: number,
): Promise<bigint | null> {
  const { rows } = await db.query(
    "SELECT last_indexed_block FROM indexer_cursors WHERE chain_id = $1",
    [chainId],
  );
  return rows[0] ? BigInt(rows[0].last_indexed_block) : null;
}

export async function setCursor(
  db: Queryable,
  chainId: number,
  block: bigint,
): Promise<void> {
  await db.query(
    `INSERT INTO indexer_cursors (chain_id, last_indexed_block, updated_at)
     VALUES ($1, $2, now())
     ON CONFLICT (chain_id) DO UPDATE SET
       last_indexed_block = EXCLUDED.last_indexed_block,
       updated_at = now()`,
    [chainId, block.toString()],
  );
}
