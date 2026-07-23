// Indexer runtime config, read from environment (see .env.example).

export interface IndexerConfig {
  databaseUrl: string;
  pollIntervalMs: number;
  blockBatchSize: bigint;
  mode: "live" | "fixtures";
}

export function loadConfig(): IndexerConfig {
  return {
    databaseUrl:
      process.env.DATABASE_URL ??
      "postgres://warptrace:warptrace@localhost:5432/warptrace",
    pollIntervalMs: Number(process.env.INDEXER_POLL_INTERVAL_MS ?? 4000),
    blockBatchSize: BigInt(process.env.INDEXER_BLOCK_BATCH_SIZE ?? 2000),
    mode: (process.env.INDEXER_MODE as "live" | "fixtures") ?? "live",
  };
}
