import { createError, getQuery, setResponseHeader } from "h3";
import { z } from "zod";
import { defineGatewayEventHandler } from "../../utils/gateway/http/errors";
import { listApprovalAudit } from "../../utils/gateway/storage/approval-audit";

const querySchema = z.object({
  hostId: z.coerce.number().int().positive().optional(),
  threadId: z.string().min(1).max(256).optional(),
  status: z.enum(["inProgress", "approved", "denied", "timedOut", "aborted"]).optional(),
  beforeId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export default defineGatewayEventHandler((event) => {
  const user = event.context.auth?.user;
  if (!user) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  const parsed = querySchema.safeParse(getQuery(event));
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Invalid filters" });
  setResponseHeader(event, "Cache-Control", "no-store");
  return listApprovalAudit(user.id, parsed.data);
});
