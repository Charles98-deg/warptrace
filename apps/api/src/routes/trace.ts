import type { FastifyInstance } from "fastify";
import type { Queryable } from "@warptrace/db";
import { getTrace } from "@warptrace/db";

// GET /trace/:messageId — the full assembled trace view.
export function registerTraceRoutes(app: FastifyInstance, db: Queryable): void {
  app.get<{ Params: { messageId: string } }>(
    "/trace/:messageId",
    async (req, reply) => {
      const trace = await getTrace(db, req.params.messageId);
      if (!trace) {
        return reply.code(404).send({ error: "trace not found" });
      }
      return trace;
    },
  );
}
