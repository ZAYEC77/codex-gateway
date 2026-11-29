export interface ApprovalAuditEntry {
  id: number;
  hostId: number;
  threadId: string;
  turnId: string;
  reviewId: string;
  status: string;
  riskLevel: string | null;
  startedAtMs: number;
  completedAtMs: number | null;
  details: {
    action: unknown;
    rationale: string | null;
    userAuthorization: string | null;
    decisionSource: string | null;
    targetItemId: string | null;
  };
}
