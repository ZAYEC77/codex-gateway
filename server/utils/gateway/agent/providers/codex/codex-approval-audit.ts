import type { HostRecord, RpcEnvelope } from "~~/shared/types";
import { currentGatewayUserId } from "../../../state/memory";
import { saveApprovalAudit } from "../../../storage/approval-audit";
import { runtimeLog } from "../../../runtime/runtime-log";
import { isApprovalAuditMethod, parseApprovalAuditEvent } from "./codex-approval-event";

export function auditCodexApproval(host: HostRecord, message: RpcEnvelope) {
  if (!isApprovalAuditMethod(message.method)) return false;
  const userId = currentGatewayUserId();
  const entry = parseApprovalAuditEvent(message.method, message.params);
  if (userId === null || entry === null) {
    runtimeLog("Approval audit notification skipped", { hostId: host.id });
    return true;
  }
  try {
    saveApprovalAudit(userId, host.id, entry);
  } catch {
    // An audit storage failure must never interrupt Codex execution. Do not log payloads.
    runtimeLog("Approval audit storage failed", { hostId: host.id });
  }
  return true;
}
