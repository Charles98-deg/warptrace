import type { SearchResult } from "@warptrace/types";
import type { Queryable } from "../pool.js";

// Resolve a free-text query to a message. Accepts a messageId directly, or a
// transaction hash which we map back to its message.
export async function resolveSearch(
  db: Queryable,
  query: string,
): Promise<SearchResult | null> {
  const q = query.trim().toLowerCase();

  const asMessage = await db.query(
    "SELECT message_id FROM messages WHERE lower(message_id) = $1",
    [q],
  );
  if (asMessage.rows[0]) {
    return { messageId: asMessage.rows[0].message_id, resolvedFrom: "messageId" };
  }

  const asTx = await db.query(
    "SELECT message_id FROM transactions WHERE lower(hash) = $1 LIMIT 1",
    [q],
  );
  if (asTx.rows[0]) {
    return { messageId: asTx.rows[0].message_id, resolvedFrom: "txHash" };
  }

  return null;
}
