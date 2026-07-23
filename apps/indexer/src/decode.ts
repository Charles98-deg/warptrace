import type { Log } from "viem";
import { decodeEventLog, type Hex } from "viem";
import type { TeleporterEventName } from "@warptrace/types";
import { teleporterAbi } from "./teleporter.js";

export interface DecodedTeleporterLog {
  name: TeleporterEventName;
  messageId: string;
  logIndex: number;
  txHash: string;
  // Present only on SendCrossChainMessage.
  destinationBlockchainId?: string;
  nonce?: string;
  originSender?: string;
  destinationAddress?: string;
  requiredGasLimit?: string;
  feeAsset?: string;
  feeAmount?: string;
  rawPayload?: string;
  // Present on ReceiveCrossChainMessage.
  sourceBlockchainId?: string;
  args: Record<string, unknown>;
}

// bigint isn't JSON-serializable; stringify recursively for args_json storage.
function jsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        jsonSafe(v),
      ]),
    );
  }
  return value;
}

// Decode a raw log into our normalized shape, or null if it isn't one of the
// four Teleporter events we track.
export function decodeTeleporterLog(log: Log): DecodedTeleporterLog | null {
  let decoded;
  try {
    decoded = decodeEventLog({
      abi: teleporterAbi,
      data: log.data,
      topics: log.topics,
    });
  } catch {
    return null; // not a Teleporter event, or an event outside our ABI
  }

  const name = decoded.eventName as TeleporterEventName;
  const args = decoded.args as Record<string, unknown>;
  const messageId = String(args.messageID);
  const base = {
    name,
    messageId,
    logIndex: log.logIndex ?? 0,
    txHash: log.transactionHash ?? "",
    args: jsonSafe(args) as Record<string, unknown>,
  };

  if (name === "SendCrossChainMessage") {
    const msg = args.message as {
      messageNonce: bigint;
      originSenderAddress: string;
      destinationBlockchainID: string;
      destinationAddress: string;
      requiredGasLimit: bigint;
      message: Hex;
    };
    const fee = args.feeInfo as { feeTokenAddress: string; amount: bigint };
    return {
      ...base,
      destinationBlockchainId: String(args.destinationBlockchainID),
      nonce: msg.messageNonce.toString(),
      originSender: msg.originSenderAddress,
      destinationAddress: msg.destinationAddress,
      requiredGasLimit: msg.requiredGasLimit.toString(),
      feeAsset: fee.feeTokenAddress,
      feeAmount: fee.amount.toString(),
      rawPayload: msg.message,
    };
  }

  if (name === "ReceiveCrossChainMessage") {
    return { ...base, sourceBlockchainId: String(args.sourceBlockchainID) };
  }

  return base;
}
