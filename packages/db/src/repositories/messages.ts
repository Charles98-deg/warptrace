import type { Message, MessageStatus, Paginated } from "@warptrace/types";
import type { Queryable } from "../pool.js";
import { toMessage } from "../mappers.js";

export interface MessageListFilter {
  status?: MessageStatus;
  sourceChainId?: number;
  destChainId?: number;
  address?: string; // matches sender OR receiver
  limit?: number;
  cursor?: string | null; // messageId to page after (created_at, message_id)
}

export interface UpsertMessageInput {
  messageId: string;
  sourceChainId: number;
  destChainId: number | null;
  nonce: string;
  senderAddr: string;
  receiverAddr: string;
  requiredGasLimit: string;
  status: MessageStatus;
  feeAsset: string | null;
  feeAmount: string | null;
  createdAtBlock: string;
}

export async function getMessage(
  db: Queryable,
  messageId: string,
): Promise<Message | null> {
  const { rows } = await db.query(
    "SELECT * FROM messages WHERE message_id = $1",
    [messageId],
  );
  return rows[0] ? toMessage(rows[0]) : null;
}

export async function listMessages(
  db: Queryable,
  filter: MessageListFilter = {},
): Promise<Paginated<Message>> {
  const where: string[] = [];
  const params: unknown[] = [];
  const push = (clause: string, value: unknown) => {
    params.push(value);
    where.push(clause.replace("$?", `$${params.length}`));
  };

  if (filter.status) push("status = $?", filter.status);
  if (filter.sourceChainId != null)
    push("source_chain_id = $?", filter.sourceChainId);
  if (filter.destChainId != null) push("dest_chain_id = $?", filter.destChainId);
  if (filter.address) {
    params.push(filter.address);
    where.push(`(sender_addr = $${params.length} OR receiver_addr = $${params.length})`);
  }

  // keyset pagination: page after the cursor message's created_at
  if (filter.cursor) {
    params.push(filter.cursor);
    where.push(
      `created_at < (SELECT created_at FROM messages WHERE message_id = $${params.length})`,
    );
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(filter.limit ?? 25, 100);

  const totalRes = await db.query(
    `SELECT count(*)::int AS n FROM messages ${whereSql}`,
    params,
  );
  const total = Number(totalRes.rows[0]?.n ?? 0);

  params.push(limit + 1); // fetch one extra to detect next page
  const { rows } = await db.query(
    `SELECT * FROM messages ${whereSql}
     ORDER BY created_at DESC, message_id DESC
     LIMIT $${params.length}`,
    params,
  );

  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).map(toMessage);
  const nextCursor = hasMore ? (page[page.length - 1]?.messageId ?? null) : null;

  return { data: page, nextCursor, total };
}

export async function upsertMessage(
  db: Queryable,
  m: UpsertMessageInput,
): Promise<void> {
  await db.query(
    `INSERT INTO messages (
       message_id, source_chain_id, dest_chain_id, nonce, sender_addr,
       receiver_addr, required_gas_limit, status, fee_asset, fee_amount,
       created_at_block
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (message_id) DO UPDATE SET
       dest_chain_id = COALESCE(EXCLUDED.dest_chain_id, messages.dest_chain_id),
       status        = EXCLUDED.status,
       fee_asset     = COALESCE(EXCLUDED.fee_asset, messages.fee_asset),
       fee_amount    = COALESCE(EXCLUDED.fee_amount, messages.fee_amount),
       updated_at    = now()`,
    [
      m.messageId,
      m.sourceChainId,
      m.destChainId,
      m.nonce,
      m.senderAddr,
      m.receiverAddr,
      m.requiredGasLimit,
      m.status,
      m.feeAsset,
      m.feeAmount,
      m.createdAtBlock,
    ],
  );
}

export async function setMessageStatus(
  db: Queryable,
  messageId: string,
  status: MessageStatus,
): Promise<void> {
  await db.query(
    "UPDATE messages SET status = $2, updated_at = now() WHERE message_id = $1",
    [messageId, status],
  );
}
