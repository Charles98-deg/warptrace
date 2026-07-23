import { createPublicClient, http, type PublicClient } from "viem";
import type { Queryable } from "@warptrace/db";
import { getCursor, setCursor } from "@warptrace/db";
import type { Chain } from "@warptrace/types";
import { decodeTeleporterLog } from "./decode.js";
import { ingestLog } from "./ingest.js";
import type { IndexerConfig } from "./config.js";

export interface ChainPoller {
  chain: Chain;
  client: PublicClient;
}

export function makePoller(chain: Chain): ChainPoller {
  const client = createPublicClient({ transport: http(chain.rpcUrl) });
  return { chain, client };
}

// Fetch and ingest Teleporter logs for one batch of blocks. Returns the block
// the cursor advanced to.
async function pollOnce(
  db: Queryable,
  poller: ChainPoller,
  config: IndexerConfig,
): Promise<void> {
  const { chain, client } = poller;
  const head = await client.getBlockNumber();

  const stored = await getCursor(db, chain.id);
  // First run: start a small window behind head so we don't scan all history.
  const from = stored != null ? stored + 1n : head > 5000n ? head - 5000n : 0n;
  if (from > head) return;

  const to =
    from + config.blockBatchSize - 1n < head
      ? from + config.blockBatchSize - 1n
      : head;

  const logs = await client.getLogs({
    address: chain.teleporterAddr as `0x${string}`,
    fromBlock: from,
    toBlock: to,
  });

  // Cache block timestamps so we don't refetch per log.
  const tsCache = new Map<bigint, string>();
  const timestampFor = async (blockNumber: bigint): Promise<string> => {
    const hit = tsCache.get(blockNumber);
    if (hit) return hit;
    const block = await client.getBlock({ blockNumber });
    const iso = new Date(Number(block.timestamp) * 1000).toISOString();
    tsCache.set(blockNumber, iso);
    return iso;
  };

  for (const log of logs) {
    const decoded = decodeTeleporterLog(log);
    if (!decoded || log.blockNumber == null) continue;
    const timestamp = await timestampFor(log.blockNumber);
    await ingestLog(
      { db, chainId: chain.id, blockNumber: log.blockNumber, timestamp },
      decoded,
    );
  }

  await setCursor(db, chain.id, to);
  if (logs.length > 0) {
    console.log(
      `[${chain.name}] blocks ${from}-${to}: ingested ${logs.length} log(s)`,
    );
  }
}

// Run the poll loop for a chain until the abort signal fires.
export async function runPoller(
  db: Queryable,
  poller: ChainPoller,
  config: IndexerConfig,
  signal: AbortSignal,
): Promise<void> {
  while (!signal.aborted) {
    try {
      await pollOnce(db, poller, config);
    } catch (err) {
      console.error(
        `[${poller.chain.name}] poll error:`,
        err instanceof Error ? err.message : err,
      );
    }
    await new Promise((r) => setTimeout(r, config.pollIntervalMs));
  }
}
