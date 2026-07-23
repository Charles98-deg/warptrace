import { z } from "zod";

// ─── Chain ────────────────────────────────────────────────────────────────────

export const ChainSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  evmChainId: z.number().int(),
  blockchainId: z.string(), // 32-byte hex, Avalanche routing key
  rpcUrl: z.string().url(),
  teleporterAddr: z.string(),
  isTestnet: z.boolean(),
  logoUrl: z.string().nullable(),
});

export type Chain = z.infer<typeof ChainSchema>;

// ─── Message status ───────────────────────────────────────────────────────────

export const MessageStatus = z.enum([
  "pending",
  "relayed",
  "delivered",
  "executed",
  "failed",
  "unknown",
]);

export type MessageStatus = z.infer<typeof MessageStatus>;

// ─── Message ──────────────────────────────────────────────────────────────────

export const MessageSchema = z.object({
  messageId: z.string(),           // 32-byte hex
  sourceChainId: z.number().int(),
  destChainId: z.number().int().nullable(),
  nonce: z.string(),               // bigint as string
  senderAddr: z.string(),
  receiverAddr: z.string(),
  requiredGasLimit: z.string(),    // bigint as string
  status: MessageStatus,
  feeAsset: z.string().nullable(),
  feeAmount: z.string().nullable(),
  createdAtBlock: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Message = z.infer<typeof MessageSchema>;

// ─── Transaction ──────────────────────────────────────────────────────────────

export const TxRole = z.enum(["source_send", "dest_receive"]);
export type TxRole = z.infer<typeof TxRole>;

export const TransactionSchema = z.object({
  hash: z.string(),
  chainId: z.number().int(),
  messageId: z.string(),
  role: TxRole,
  blockNumber: z.string(),
  fromAddr: z.string(),
  toAddr: z.string(),
  gasUsed: z.string(),
  status: z.number().int(),        // receipt status 0/1
  timestamp: z.string().datetime(),
});

export type Transaction = z.infer<typeof TransactionSchema>;

// ─── Event ────────────────────────────────────────────────────────────────────

export const TeleporterEventName = z.enum([
  "SendCrossChainMessage",
  "ReceiveCrossChainMessage",
  "MessageExecuted",
  "MessageExecutionFailed",
]);

export type TeleporterEventName = z.infer<typeof TeleporterEventName>;

export const EventSchema = z.object({
  id: z.number().int(),
  txHash: z.string(),
  messageId: z.string(),
  name: TeleporterEventName,
  logIndex: z.number().int(),
  argsJson: z.record(z.unknown()),
});

export type Event = z.infer<typeof EventSchema>;

// ─── Payload ──────────────────────────────────────────────────────────────────

export const PayloadKind = z.enum(["ictt_transfer", "raw_call", "unknown"]);
export type PayloadKind = z.infer<typeof PayloadKind>;

export const PayloadSchema = z.object({
  messageId: z.string(),
  raw: z.string(),                 // hex
  decodedKind: PayloadKind,
  functionName: z.string().nullable(),
  paramsJson: z.record(z.unknown()).nullable(),
  abiMatched: z.boolean(),
});

export type Payload = z.infer<typeof PayloadSchema>;

// ─── Failure ──────────────────────────────────────────────────────────────────

export const FailureCategory = z.enum([
  "execution_reverted",
  "out_of_gas",
  "not_relayed",
  "invalid_payload",
  "unsupported_chain",
  "rpc_timeout",
  "unknown",
]);

export type FailureCategory = z.infer<typeof FailureCategory>;

export const FailureSchema = z.object({
  messageId: z.string(),
  category: FailureCategory,
  confidence: z.number().min(0).max(1),
  reason: z.string(),
  evidenceJson: z.record(z.unknown()),
  suggestedFix: z.string(),
});

export type Failure = z.infer<typeof FailureSchema>;

// ─── Timeline ─────────────────────────────────────────────────────────────────

export const TimelineStep = z.enum([
  "created",
  "relayed",
  "received",
  "executed",
  "failed",
]);

export type TimelineStep = z.infer<typeof TimelineStep>;

export const TimelineEntrySchema = z.object({
  id: z.number().int(),
  messageId: z.string(),
  step: TimelineStep,
  chainId: z.number().int(),
  txHash: z.string().nullable(),
  occurredAt: z.string().datetime(),
  ordinal: z.number().int(),
});

export type TimelineEntry = z.infer<typeof TimelineEntrySchema>;

// ─── Trace (full assembled view) ─────────────────────────────────────────────

export const TraceSchema = z.object({
  message: MessageSchema,
  sourceChain: ChainSchema,
  destChain: ChainSchema.nullable(),
  transactions: z.array(TransactionSchema),
  events: z.array(EventSchema),
  payload: PayloadSchema.nullable(),
  failure: FailureSchema.nullable(),
  timeline: z.array(TimelineEntrySchema),
});

export type Trace = z.infer<typeof TraceSchema>;

// ─── API response envelopes ───────────────────────────────────────────────────

export const PaginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    data: z.array(item),
    nextCursor: z.string().nullable(),
    total: z.number().int(),
  });

export type Paginated<T> = {
  data: T[];
  nextCursor: string | null;
  total: number;
};

export const SearchResultSchema = z.object({
  messageId: z.string(),
  resolvedFrom: z.enum(["messageId", "txHash"]),
});

export type SearchResult = z.infer<typeof SearchResultSchema>;
