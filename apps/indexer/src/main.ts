import { getPool, closePool, listChains } from "@warptrace/db";
import { loadConfig } from "./config.js";
import { makePoller, runPoller } from "./poller.js";

async function main(): Promise<void> {
  const config = loadConfig();
  console.log(`[indexer] starting in ${config.mode} mode`);

  if (config.mode === "fixtures") {
    console.log("[indexer] fixtures mode is not yet implemented; exiting.");
    return;
  }

  const pool = getPool(config.databaseUrl);
  const chains = await listChains(pool);

  if (chains.length === 0) {
    console.error("[indexer] no chains configured — run db:migrate first");
    process.exit(1);
  }

  const controller = new AbortController();
  const shutdown = () => {
    console.log("\n[indexer] shutting down...");
    controller.abort();
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  console.log(
    `[indexer] polling ${chains.length} chain(s): ${chains.map((c) => c.name).join(", ")}`,
  );

  const pollers = chains
    .filter((c) => c.rpcUrl && c.rpcUrl.startsWith("http"))
    .map((c) => runPoller(pool, makePoller(c), config, controller.signal));

  await Promise.all(pollers);
  await closePool();
  console.log("[indexer] stopped");
}

main().catch((err) => {
  console.error("[indexer] fatal:", err);
  process.exit(1);
});
