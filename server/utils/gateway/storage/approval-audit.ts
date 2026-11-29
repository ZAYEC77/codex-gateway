import type { ApprovalAuditEntry } from "~~/shared/approval-audit";
import { decryptJson, encryptJson } from "./crypto";
import { gatewayDatabase } from "./database";

export function saveApprovalAudit(
  userId: number,
  hostId: number,
  entry: Omit<ApprovalAuditEntry, "id" | "hostId">,
) {
  gatewayDatabase().prepare(`
    INSERT INTO approval_audit (
      user_id, host_id, thread_id, turn_id, review_id, status, risk_level,
      started_at_ms, completed_at_ms, encrypted_details
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, host_id, thread_id, review_id) DO UPDATE SET
      status = excluded.status,
      risk_level = excluded.risk_level,
      completed_at_ms = excluded.completed_at_ms,
      encrypted_details = excluded.encrypted_details
    WHERE approval_audit.completed_at_ms IS NULL
      AND excluded.completed_at_ms IS NOT NULL
  `).run(
    userId, hostId, entry.threadId, entry.turnId, entry.reviewId, entry.status,
    entry.riskLevel, entry.startedAtMs, entry.completedAtMs, encryptJson(entry.details),
  );
}

export function listApprovalAudit(
  userId: number,
  filters: { hostId?: number; threadId?: string; status?: string; beforeId?: number; limit: number },
) {
  const clauses = ["user_id = ?"];
  const values: Array<string | number> = [userId];
  if (filters.hostId !== undefined) {
    clauses.push("host_id = ?");
    values.push(filters.hostId);
  }
  if (filters.threadId !== undefined) {
    clauses.push("thread_id = ?");
    values.push(filters.threadId);
  }
  if (filters.status !== undefined) {
    clauses.push("status = ?");
    values.push(filters.status);
  }
  if (filters.beforeId !== undefined) {
    clauses.push("id < ?");
    values.push(filters.beforeId);
  }
  const rows = gatewayDatabase().prepare(`
    SELECT * FROM approval_audit WHERE ${clauses.join(" AND ")}
    ORDER BY id DESC LIMIT ?
  `).all(...values, filters.limit + 1);
  const items: ApprovalAuditEntry[] = rows.slice(0, filters.limit).map((row) => ({
    id: Number(row.id),
    hostId: Number(row.host_id),
    threadId: String(row.thread_id),
    turnId: String(row.turn_id),
    reviewId: String(row.review_id),
    status: String(row.status),
    riskLevel: row.risk_level == null ? null : String(row.risk_level),
    startedAtMs: Number(row.started_at_ms),
    completedAtMs: row.completed_at_ms == null ? null : Number(row.completed_at_ms),
    details: decryptJson(String(row.encrypted_details)) as ApprovalAuditEntry["details"],
  }));
  return { items, nextBeforeId: rows.length > filters.limit ? items.at(-1)?.id ?? null : null };
}
