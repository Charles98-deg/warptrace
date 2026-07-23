import type { FastifyInstance } from "fastify";
import type { Queryable } from "@warptrace/db";
import { listChains } from "@warptrace/db";

// GET /chains — every chain WarpTrace indexes.
export function registerChainRoutes(app: FastifyInstance, db: Queryable): void {
  app.get("/chains", async () => {
    const chains = await listChains(db);
    return { data: chains };
  });
}
