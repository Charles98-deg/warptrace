import type { Trace } from "@warptrace/types";
import type { Queryable } from "../pool.js";
import { getMessage } from "./messages.js";
import { getChain } from "./chains.js";
import {
  getTransactionsForMessage,
  getEventsForMessage,
  getPayload,
  getFailure,
  getTimelineForMessage,
} from "./artifacts.js";

// Assemble the full Trace view for a message: message + both chains + all
// transactions, events, payload, failure, and the ordered timeline.
export async function getTrace(
  db: Queryable,
  messageId: string,
): Promise<Trace | null> {
  const message = await getMessage(db, messageId);
  if (!message) return null;

  const [sourceChain, destChain, transactions, events, payload, failure, timeline] =
    await Promise.all([
      getChain(db, message.sourceChainId),
      message.destChainId != null
        ? getChain(db, message.destChainId)
        : Promise.resolve(null),
      getTransactionsForMessage(db, messageId),
      getEventsForMessage(db, messageId),
      getPayload(db, messageId),
      getFailure(db, messageId),
      getTimelineForMessage(db, messageId),
    ]);

  if (!sourceChain) return null; // referential integrity guarantees this exists

  return {
    message,
    sourceChain,
    destChain,
    transactions,
    events,
    payload,
    failure,
    timeline,
  };
}
