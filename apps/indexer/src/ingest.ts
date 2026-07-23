import type { Queryable } from "@warptrace/db";
import {
  upsertMessage,
  setMessageStatus,
  upsertTransaction,
  insertEvent,
  addTimelineEntry,
  upsertPayload,
  getChainByBlockchainId,
} from "@warptrace/db";
import type { TimelineStep } from "@warptrace/types";
import type { DecodedTeleporterLog } from "./decode.js";

export interface IngestContext {
  db: Queryable;
  chainId: number; // the chain this log was observed on
  blockNumber: bigint;
  timestamp: string; // ISO
}

const STEP_BY_EVENT: Record<string, TimelineStep> = {
  SendCrossChainMessage: "created",
  ReceiveCrossChainMessage: "received",
  MessageExecuted: "executed",
  MessageExecutionFailed: "failed",
};

// Apply a single decoded log to the database. Idempotent — safe to replay.
export async function ingestLog(
  ctx: IngestContext,
  log: DecodedTeleporterLog,
): Promise<void> {
  const { db, chainId, blockNumber, timestamp } = ctx;

  if (log.name === "SendCrossChainMessage") {
    const destChain = log.destinationBlockchainId
      ? await getChainByBlockchainId(db, log.destinationBlockchainId)
      : null;

    await upsertMessage(db, {
      messageId: log.messageId,
      sourceChainId: chainId,
      destChainId: destChain?.id ?? null,
      nonce: log.nonce ?? "0",
      senderAddr: log.originSender ?? "",
      receiverAddr: log.destinationAddress ?? "",
      requiredGasLimit: log.requiredGasLimit ?? "0",
      status: "pending",
      feeAsset: log.feeAsset ?? null,
      feeAmount: log.feeAmount ?? null,
      createdAtBlock: blockNumber.toString(),
    });

    if (log.rawPayload) {
      await upsertPayload(db, {
        messageId: log.messageId,
        raw: log.rawPayload,
        decodedKind: "unknown",
        functionName: null,
        paramsJson: null,
        abiMatched: false,
      });
    }
  } else {
    // Receive/Executed/Failed reference a message that may live on another
    // chain we've already indexed. Advance status; the row is created lazily
    // by the source-side Send, so guard status updates behind existence.
    const status =
      log.name === "ReceiveCrossChainMessage"
        ? "delivered"
        : log.name === "MessageExecuted"
          ? "executed"
          : "failed";
    await setMessageStatus(db, log.messageId, status).catch(() => {
      /* message not yet indexed from source side; timeline still recorded */
    });
  }

  // transaction (upsert; role depends on side)
  const role = log.name === "SendCrossChainMessage" ? "source_send" : "dest_receive";
  await upsertTransaction(db, {
    hash: log.txHash,
    chainId,
    messageId: log.messageId,
    role,
    blockNumber: blockNumber.toString(),
    fromAddr: log.originSender ?? "",
    toAddr: log.destinationAddress ?? "",
    gasUsed: "0",
    status: log.name === "MessageExecutionFailed" ? 0 : 1,
    timestamp,
  }).catch(() => {
    /* FK to messages may not exist yet for dest-only events */
  });

  await insertEvent(db, {
    txHash: log.txHash,
    chainId,
    messageId: log.messageId,
    name: log.name,
    logIndex: log.logIndex,
    argsJson: log.args,
  }).catch(() => {});

  const step = STEP_BY_EVENT[log.name];
  if (step) {
    await addTimelineEntry(db, {
      messageId: log.messageId,
      step,
      chainId,
      txHash: log.txHash,
      occurredAt: timestamp,
      ordinal: log.name === "SendCrossChainMessage" ? 0 : 1,
    }).catch(() => {});
  }
}
