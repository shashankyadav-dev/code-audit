
import type { ReviewResult } from "../reviewer/schema.js";

export interface AuditResult {
  status: "PASS" | "FAIL";
  findings: ReviewResult["findings"];
  summary: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export function validateReview(
  review: ReviewResult
): AuditResult {
  const findings = review.findings;

  const summary = {
    total: findings.length,
    critical: findings.filter(
      (item) => item.severity === "critical"
    ).length,
    high: findings.filter(
      (item) => item.severity === "high"
    ).length,
    medium: findings.filter(
      (item) => item.severity === "medium"
    ).length,
    low: findings.filter(
      (item) => item.severity === "low"
    ).length,
  };

  const hasScopeViolation = findings.some(
    (item) => item.category === "scope"
  );

  const hasBlockingIssues =
    summary.critical > 0 || summary.high > 0 || hasScopeViolation;

  return {
    status: hasBlockingIssues ? "FAIL" : "PASS",
    findings,
    summary,
  };
}
