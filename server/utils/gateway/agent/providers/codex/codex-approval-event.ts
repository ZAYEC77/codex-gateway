import { z } from "zod";

const timestamp = z.number().int().nonnegative().max(8_640_000_000_000_000);
const payload = z.object({
  threadId: z.string().min(1).max(256),
  turnId: z.string().min(1).max(256),
  reviewId: z.string().min(1).max(256),
  targetItemId: z.string().nullable().optional(),
  startedAtMs: timestamp,
  completedAtMs: timestamp.optional(),
  decisionSource: z.string().max(64).optional(),
  review: z.object({
    status: z.enum(["inProgress", "approved", "denied", "timedOut", "aborted"]),
    riskLevel: z.enum(["low", "medium", "high", "critical"]).nullable().optional(),
    userAuthorization: z.string().max(64).nullable().optional(),
    rationale: z.string().nullable().optional(),
  }),
  action: z.object({ type: z.string().max(64) }).passthrough(),
});

export function isApprovalAuditMethod(method: unknown) {
  return method === "item/autoApprovalReview/started" ||
    method === "item/autoApprovalReview/completed";
}

export function parseApprovalAuditEvent(method: unknown, params: unknown) {
  if (!isApprovalAuditMethod(method)) return null;
  const parsed = payload.safeParse(params);
  if (!parsed.success) return null;
  const p = parsed.data;
  const completed = method === "item/autoApprovalReview/completed";
  if (completed) {
    if (p.completedAtMs === undefined || p.completedAtMs < p.startedAtMs ||
      p.review.status === "inProgress") return null;
  } else if (p.review.status !== "inProgress") return null;
  return {
    threadId: p.threadId,
    turnId: p.turnId,
    reviewId: p.reviewId,
    status: p.review.status,
    riskLevel: p.review.riskLevel ?? null,
    startedAtMs: p.startedAtMs,
    completedAtMs: completed ? p.completedAtMs! : null,
    details: {
      // stdin is never retained; only the type is needed for these actions.
      action: p.action.type === "writeStdin" ? { type: "writeStdin" } : p.action,
      rationale: p.review.rationale ?? null,
      userAuthorization: p.review.userAuthorization ?? null,
      decisionSource: completed ? p.decisionSource ?? null : null,
      targetItemId: p.targetItemId ?? null,
    },
  };
}
