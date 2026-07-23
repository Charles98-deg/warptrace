import type {
  Chain,
  Message,
  Transaction,
  Event,
  Payload,
  Failure,
  TimelineEntry,
} from "@warptrace/types";

// DB rows arrive snake_cased with NUMERIC as string and TIMESTAMPTZ as Date.
// These mappers normalize to the camelCase, string-timestamp API shapes.

const iso = (v: Date | string): string =>
  v instanceof Date ? v.toISOString() : new Date(v).toISOString();

export function toChain(r: Record<string, unknown>): Chain {
  return {
    id: Number(r.id),
    name: String(r.name),
    evmChainId: Number(r.evm_chain_id),
    blockchainId: String(r.blockchain_id),
    rpcUrl: String(r.rpc_url),
    teleporterAddr: String(r.teleporter_addr),
    isTestnet: Boolean(r.is_testnet),
    logoUrl: (r.logo_url as string | null) ?? null,
  };
}

export function toMessage(r: Record<string, unknown>): Message {
  return {
    messageId: String(r.message_id),
    sourceChainId: Number(r.source_chain_id),
    destChainId: r.dest_chain_id == null ? null : Number(r.dest_chain_id),
    nonce: String(r.nonce),
    senderAddr: String(r.sender_addr),
    receiverAddr: String(r.receiver_addr),
    requiredGasLimit: String(r.required_gas_limit),
    status: r.status as Message["status"],
    feeAsset: (r.fee_asset as string | null) ?? null,
    feeAmount: r.fee_amount == null ? null : String(r.fee_amount),
    createdAtBlock: String(r.created_at_block),
    createdAt: iso(r.created_at as Date | string),
    updatedAt: iso(r.updated_at as Date | string),
  };
}

export function toTransaction(r: Record<string, unknown>): Transaction {
  return {
    hash: String(r.hash),
    chainId: Number(r.chain_id),
    messageId: String(r.message_id),
    role: r.role as Transaction["role"],
    blockNumber: String(r.block_number),
    fromAddr: String(r.from_addr),
    toAddr: String(r.to_addr),
    gasUsed: String(r.gas_used),
    status: Number(r.status),
    timestamp: iso(r.timestamp as Date | string),
  };
}

export function toEvent(r: Record<string, unknown>): Event {
  return {
    id: Number(r.id),
    txHash: String(r.tx_hash),
    messageId: String(r.message_id),
    name: r.name as Event["name"],
    logIndex: Number(r.log_index),
    argsJson: (r.args_json as Record<string, unknown>) ?? {},
  };
}

export function toPayload(r: Record<string, unknown>): Payload {
  return {
    messageId: String(r.message_id),
    raw: String(r.raw),
    decodedKind: r.decoded_kind as Payload["decodedKind"],
    functionName: (r.function_name as string | null) ?? null,
    paramsJson: (r.params_json as Record<string, unknown> | null) ?? null,
    abiMatched: Boolean(r.abi_matched),
  };
}

export function toFailure(r: Record<string, unknown>): Failure {
  return {
    messageId: String(r.message_id),
    category: r.category as Failure["category"],
    confidence: Number(r.confidence),
    reason: String(r.reason),
    evidenceJson: (r.evidence_json as Record<string, unknown>) ?? {},
    suggestedFix: String(r.suggested_fix),
  };
}

export function toTimelineEntry(r: Record<string, unknown>): TimelineEntry {
  return {
    id: Number(r.id),
    messageId: String(r.message_id),
    step: r.step as TimelineEntry["step"],
    chainId: Number(r.chain_id),
    txHash: (r.tx_hash as string | null) ?? null,
    occurredAt: iso(r.occurred_at as Date | string),
    ordinal: Number(r.ordinal),
  };
}
