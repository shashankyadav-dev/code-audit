import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateReview } from "../src/validator/results.ts";

describe("validateReview", () => {
  it("passes when there are no findings", () => {
    const result = validateReview({ findings: [] });

    assert.equal(result.status, "PASS");
    assert.equal(result.summary.total, 0);
  });

  it("fails when a high finding is present", () => {
    const result = validateReview({
      findings: [
        {
          category: "security",
          severity: "high",
          file: "src/app.js",
          message: "Secret logged",
          reason: "Credentials must not be written to logs",
        },
      ],
    });

    assert.equal(result.status, "FAIL");
  });

  it("fails when a scope finding is present even if severity is medium", () => {
    const result = validateReview({
      findings: [
        {
          category: "scope",
          severity: "medium",
          file: "src/models/Contact.js",
          line: 15,
          message: "Added email field to Contact model",
          reason: "The intended task was to update the README",
        },
      ],
    });

    assert.equal(result.status, "FAIL");
    assert.equal(result.summary.medium, 1);
  });

  it("passes medium findings that are not scope violations", () => {
    const result = validateReview({
      findings: [
        {
          category: "tests",
          severity: "medium",
          file: "src/models/Contact.js",
          message: "Missing tests for email field",
          reason: "New schema behavior should be covered",
        },
      ],
    });

    assert.equal(result.status, "PASS");
  });
});
