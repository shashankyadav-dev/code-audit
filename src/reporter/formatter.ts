
import type { AuditResult } from "../validator/results.js";

export function formatReport(result: AuditResult): void {
  console.log("\n================================");
  console.log("          CODE AUDIT");
  console.log("================================\n");

  console.log(`Status: ${result.status}\n`);

  console.log("Summary:");
  console.log(`Critical: ${result.summary.critical}`);
  console.log(`High:     ${result.summary.high}`);
  console.log(`Medium:   ${result.summary.medium}`);
  console.log(`Low:      ${result.summary.low}`);
  console.log(`Total:    ${result.summary.total}`);

  if (result.findings.length === 0) {
    console.log("\nNo issues found.");
  }

  for (const finding of result.findings) {
    console.log("\n--------------------------------");
    console.log(`[${finding.severity.toUpperCase()}] ${finding.category}`);
    console.log(`File: ${finding.file}`);

    if (finding.line !== undefined) {
      console.log(`Line: ${finding.line}`);
    }

    console.log(`Issue: ${finding.message}`);
    console.log(`Reason: ${finding.reason}`);

    if (finding.rule) {
      console.log(`Rule: ${finding.rule}`);
    }
  }

  console.log("\n================================");
  console.log(`FINAL RESULT: ${result.status}`);
  console.log("================================\n");
}
