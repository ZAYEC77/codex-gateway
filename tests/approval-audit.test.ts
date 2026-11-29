import { test } from "node:test";
import assert from "node:assert/strict";
import { parseApprovalAuditEvent } from "../server/utils/gateway/agent/providers/codex/codex-approval-event.ts";

const started = {
  threadId: "thread", turnId: "turn", reviewId: "review",
  startedAtMs: 100, review: { status: "inProgress" },
  action: { type: "command", command: "echo hello" },
};
test("parses Guardian start and completion", () => {
  assert.equal(parseApprovalAuditEvent("item/autoApprovalReview/started", started)?.status, "inProgress");
  const done = parseApprovalAuditEvent("item/autoApprovalReview/completed", {
    ...started, completedAtMs: 200, decisionSource: "agent",
    review: { status: "denied", riskLevel: "high", rationale: "Denied" },
  });
  assert.equal(done?.status, "denied");
  assert.equal(done?.completedAtMs, 200);
  assert.equal(done?.details.rationale, "Denied");
});
test("does not infer approvals or retain stdin", () => {
  assert.equal(parseApprovalAuditEvent("item/started", started), null);
  assert.equal(parseApprovalAuditEvent("item/autoApprovalReview/completed", started), null);
  assert.deepEqual(parseApprovalAuditEvent("item/autoApprovalReview/started", {
    ...started, action: { type: "writeStdin", stdin: "secret" },
  })?.details.action, { type: "writeStdin" });
});
