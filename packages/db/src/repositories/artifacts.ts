import type {
  Transaction,
  Event,
  Payload,
  Failure,
  TimelineEntry,
  TxRole,
  TeleporterEventName,
  TimelineStep,
} from "@warptrace/types";
import type { Queryable } from "../pool.js";
import {
  toTransaction,
  toEvent,
  toPayload,
  toFailure,
  toTimelineEntry,
} from "../mappers.js";

// ─── transactions ──────────────────────────────────────────────────────────

export interface UpsertTxInput {
  hash: string;
  chainId: number;
  messageId: string;
  role: TxRole;
  blockNumber: string;
  fromAddr: string;
  toAddr: string;
  gasUsed: string;
  status: number;
  timestamp: string;
}

export async function upsertTransaction(
  db: Queryable,
  t: UpsertTxInput,
): Promise<void> {
  await db.query(
    `INSERT INTO transactions (
       hash, chain_id, message_id, role, block_number, from_addr, to_addr,
       gas_used, status, timestamp
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (hash, chain_id) DO UPDATE SET
       gas_used = EXCLUDED.gas_used,
       status   = EXCLUDED.status`,
    [
      t.hash,
      t.chainId,
      t.messageId,
      t.role,
      t.blockNumber,
      t.fromAddr,
      t.toAddr,
      t.gasUsed,
      t.status,
      t.timestamp,
    ],
  );
}

export async function getTransactionsForMessage(
  db: Queryable,
  messageId: string,
): Promise<Transaction[]> {
  const { rows } = await db.query(
    "SELECT * FROM transactions WHERE message_id = $1 ORDER BY timestamp",
    [messageId],
  );
  return rows.map(toTransaction);
}

// ─── events ──────────────────────────────────────────────────────────────────

export interface InsertEventInput {
  txHash: string;
  chainId: number;
  messageId: string;
  name: TeleporterEventName;
  logIndex: number;
  argsJson: Record<string, unknown>;
}

export async function insertEvent(
  db: Queryable,
  e: InsertEventInput,
): Promise<void> {
  await db.query(
    `INSERT INTO events (tx_hash, chain_id, message_id, name, log_index, args_json)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (tx_hash, chain_id, log_index) DO NOTHING`,
    [e.txHash, e.chainId, e.messageId, e.name, e.logIndex, e.argsJson],
  );
}

export async function getEventsForMessage(
  db: Queryable,
  messageId: string,
): Promise<Event[]> {
  const { rows } = await db.query(
    "SELECT * FROM events WHERE message_id = $1 ORDER BY id",
    [messageId],
  );
  return rows.map(toEvent);
}

// ─── payload ──────────────────────────────────────────────────────────────────

export async function upsertPayload(
  db: Queryable,
  p: Payload,
): Promise<void> {
  await db.query(
    `INSERT INTO payloads (message_id, raw, decoded_kind, function_name, params_json, abi_matched)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (message_id) DO UPDATE SET
       raw = EXCLUDED.raw, decoded_kind = EXCLUDED.decoded_kind,
       function_name = EXCLUDED.function_name, params_json = EXCLUDED.params_json,
       abi_matched = EXCLUDED.abi_matched`,
    [p.messageId, p.raw, p.decodedKind, p.functionName, p.paramsJson, p.abiMatched],
  );
}

export async function getPayload(
  db: Queryable,
  messageId: string,
): Promise<Payload | null> {
  const { rows } = await db.query(
    "SELECT * FROM payloads WHERE message_id = $1",
    [messageId],
  );
  return rows[0] ? toPayload(rows[0]) : null;
}

// ─── failure ──────────────────────────────────────────────────────────────────

export async function upsertFailure(
  db: Queryable,
  f: Failure,
): Promise<void> {
  await db.query(
    `INSERT INTO failures (message_id, category, confidence, reason, evidence_json, suggested_fix)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (message_id) DO UPDATE SET
       category = EXCLUDED.category, confidence = EXCLUDED.confidence,
       reason = EXCLUDED.reason, evidence_json = EXCLUDED.evidence_json,
       suggested_fix = EXCLUDED.suggested_fix`,
    [f.messageId, f.category, f.confidence, f.reason, f.evidenceJson, f.suggestedFix],
  );
}

export async function getFailure(
  db: Queryable,
  messageId: string,
): Promise<Failure | null> {
  const { rows } = await db.query(
    "SELECT * FROM failures WHERE message_id = $1",
    [messageId],
  );
  return rows[0] ? toFailure(rows[0]) : null;
}

// ─── timeline ──────────────────────────────────────────────────────────────────

export interface AddTimelineInput {
  messageId: string;
  step: TimelineStep;
  chainId: number;
  txHash: string | null;
  occurredAt: string;
  ordinal: number;
}

export async function addTimelineEntry(
  db: Queryable,
  t: AddTimelineInput,
): Promise<void> {
  await db.query(
    `INSERT INTO timeline_entries (message_id, step, chain_id, tx_hash, occurred_at, ordinal)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (message_id, step, ordinal) DO NOTHING`,
    [t.messageId, t.step, t.chainId, t.txHash, t.occurredAt, t.ordinal],
  );
}

export async function getTimelineForMessage(
  db: Queryable,
  messageId: string,
): Promise<TimelineEntry[]> {
  const { rows } = await db.query(
    "SELECT * FROM timeline_entries WHERE message_id = $1 ORDER BY ordinal",
    [messageId],
  );
  return rows.map(toTimelineEntry);
}
