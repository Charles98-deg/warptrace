import type { Chain } from "@warptrace/types";
import type { Queryable } from "../pool.js";
import { toChain } from "../mappers.js";

export async function listChains(db: Queryable): Promise<Chain[]> {
  const { rows } = await db.query("SELECT * FROM chains ORDER BY id");
  return rows.map(toChain);
}

export async function getChain(
  db: Queryable,
  id: number,
): Promise<Chain | null> {
  const { rows } = await db.query("SELECT * FROM chains WHERE id = $1", [id]);
  return rows[0] ? toChain(rows[0]) : null;
}

export async function getChainByBlockchainId(
  db: Queryable,
  blockchainId: string,
): Promise<Chain | null> {
  const { rows } = await db.query(
    "SELECT * FROM chains WHERE blockchain_id = $1",
    [blockchainId],
  );
  return rows[0] ? toChain(rows[0]) : null;
}
