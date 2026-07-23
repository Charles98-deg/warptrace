import Fastify from "fastify";
import cors from "@fastify/cors";
import { getPool, closePool } from "@warptrace/db";
import { loadConfig } from "./config.js";
import { registerChainRoutes } from "./routes/chains.js";
import { registerMessageRoutes } from "./routes/messages.js";
import { registerTraceRoutes } from "./routes/trace.js";
import { registerSearchRoutes } from "./routes/search.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const pool = getPool(config.databaseUrl);

  const app = Fastify({ logger: true });
  await app.register(cors, { origin: true });

  app.get("/health", async () => ({ ok: true }));

  registerChainRoutes(app, pool);
  registerMessageRoutes(app, pool);
  registerTraceRoutes(app, pool);
  registerSearchRoutes(app, pool);

  const shutdown = async () => {
    app.log.info("shutting down...");
    await app.close();
    await closePool();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await app.listen({ host: config.host, port: config.port });
}

main().catch((err) => {
  console.error("[api] fatal:", err);
  process.exit(1);
});
