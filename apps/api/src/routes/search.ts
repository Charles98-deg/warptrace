import type { FastifyInstance } from "fastify";
import type { Queryable } from "@warptrace/db";
import { resolveSearch } from "@warptrace/db";

// GET /search?q=... — resolve a messageId or tx hash to a message.
export function registerSearchRoutes(app: FastifyInstance, db: Queryable): void {
  app.get<{ Querystring: { q?: string } }>("/search", async (req, reply) => {
    const q = req.query.q?.trim();
    if (!q) {
      return reply.code(400).send({ error: "query parameter 'q' is required" });
    }
    const result = await resolveSearch(db, q);
    if (!result) {
      return reply.code(404).send({ error: "no match", query: q });
    }
    return result;
  });
}
