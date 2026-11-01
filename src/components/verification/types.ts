/**
 * Document verification types — see platform-backend docs/document-verification.md (§3, §5).
 * Every field is optional on the document side: old uploads have no verification data.
 */

export type VerificationSubjectType = "org_document" | "ship_document" | "manual_payment";

export type VerificationCheckStatus = "pass" | "warn" | "fail" | "skipped";

export interface VerificationCheck {
  code: string;
  status: VerificationCheckStatus;
  /** English message from the backend (fallback when no translation exists). */
  message?: string | null;
  details?: Record<string, unknown> | null;
}

export type VerificationStatus =
  | "pending_review"
  | "auto_approved"
  | "approved"
  | "rejected"
  | "superseded";

export type VerificationRiskLevel = "low" | "medium" | "high";

/** Summary object embedded in document responses as `verification` (§5). */
export interface VerificationSummary {
  id: number;
  status: VerificationStatus | string;
  risk_level?: VerificationRiskLevel | string | null;
  checks?: VerificationCheck[] | null;
  failed_checks?: string[] | null;
  due_at?: string | null;
  /** Not part of the summary contract; used when a backend includes it. */
  checks_ran_at?: string | null;
}

/** JSON-serialisable declared fields, sent as ONE multipart field `declared_fields` (§2). */
export type DeclaredFields = Record<string, string | number | string[]>;

/** True once the backend has produced check results we can show. */
export function verificationChecksReady(v?: VerificationSummary | null): boolean {
  if (!v) return false;
  if (v.checks_ran_at) return true;
  return Array.isArray(v.checks) && v.checks.length > 0;
}

/** Checks the uploader should act on: failures first, then warnings. */
export function verificationIssues(v?: VerificationSummary | null): VerificationCheck[] {
  const checks = Array.isArray(v?.checks) ? v.checks : [];
  return [
    ...checks.filter((c) => c.status === "fail"),
    ...checks.filter((c) => c.status === "warn"),
  ];
}

/** Display state for a document, combining its verification record and its own status. */
export type VerificationDisplayState = "pending_review" | "auto_approved" | "approved" | "rejected";

export function verificationDisplayState(
  verification: VerificationSummary | null | undefined,
  documentStatus?: string | null,
): VerificationDisplayState {
  const docStatus = (documentStatus ?? "").toLowerCase();
  // A final decision on the document itself always wins (e.g. CS reversed an auto-approval).
  if (docStatus === "in_active" || docStatus === "rejected") return "rejected";
  const status = verification?.status;
  if (status === "rejected") return "rejected";
  if (status === "auto_approved") return docStatus === "approved" || !docStatus ? "auto_approved" : "pending_review";
  if (status === "approved") return "approved";
  if (docStatus === "approved") return "approved";
  return "pending_review";
}
