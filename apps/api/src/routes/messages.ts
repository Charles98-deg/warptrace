import type { FastifyInstance } from "fastify";
import type { Queryable } from "@warptrace/db";
import { listMessages, getMessage } from "@warptrace/db";
import type { MessageStatus } from "@warptrace/types";

interface ListQuery {
  status?: MessageStatus;
  sourceChainId?: string;
  destChainId?: string;
  address?: string;
  limit?: string;
  cursor?: string;
}

// GET /messages — filtered, keyset-paginated list.
// GET /messages/:id — a single message header.
export function registerMessageRoutes(app: FastifyInstance, db: Queryable): void {
  app.get<{ Querystring: ListQuery }>("/messages", async (req) => {
    const q = req.query;
    return listMessages(db, {
      status: q.status,
      sourceChainId: q.sourceChainId ? Number(q.sourceChainId) : undefined,
      destChainId: q.destChainId ? Number(q.destChainId) : undefined,
      address: q.address,
      limit: q.limit ? Number(q.limit) : undefined,
      cursor: q.cursor ?? null,
    });
  });

  app.get<{ Params: { id: string } }>("/messages/:id", async (req, reply) => {
    const message = await getMessage(db, req.params.id);
    if (!message) {
      return reply.code(404).send({ error: "message not found" });
    }
    return message;
  });
}
