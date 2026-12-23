import "dotenv/config";
import { stat } from "node:fs/promises";
import path from "node:path";

import { Command } from "commander";

import {
  assertGitRepository,
  getStagedDiff,
  getStagedFiles,
} from "../git/diff.js";
import { buildContext } from "../context/builder.js";
import { loadRepositoryRules } from "../rules/loader.js";
import { reviewCode } from "../reviewer/agent.js";
import { validateReview } from "../validator/results.js";
import { formatReport } from "../reporter/formatter.js";

const program = new Command();

async function resolveTargetRepoPath(): Promise<string> {
  const configuredPath = process.env.TARGET_REPO_PATH?.trim();

  if (!configuredPath) {
    throw new Error(
      "TARGET_REPO_PATH is missing in .env. Set it to the repository you want to audit."
    );
  }

  const repoPath = path.resolve(configuredPath);

  try {
    const stats = await stat(repoPath);

    if (!stats.isDirectory()) {
      throw new Error(
        `TARGET_REPO_PATH is not a directory: ${repoPath}`
      );
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("TARGET_REPO_PATH is not a directory")
    ) {
      throw error;
    }

    throw new Error(
      `TARGET_REPO_PATH is invalid or does not exist: ${repoPath}`
    );
  }

  await assertGitRepository(repoPath);

  return repoPath;
}

function resolveAuditTask(): string {
  const auditTask = process.env.AUDIT_TASK?.trim();

  if (!auditTask) {
    throw new Error(
      "AUDIT_TASK is missing in .env. Describe the intended change so the reviewer can check scope."
    );
  }

  return auditTask;
}

program
  .name("code-audit")
  .description("AI-powered local code auditor")
  .version("1.0.0");

program.action(async () => {
  try {
    const repoPath = await resolveTargetRepoPath();
    const auditTask = resolveAuditTask();
    const repositoryRules = await loadRepositoryRules(repoPath);

    console.log("\nStarting code audit...\n");
    console.log(`Target repository: ${repoPath}`);
    console.log(`Audit task: ${auditTask}`);

    if (repositoryRules.warning) {
      console.warn(repositoryRules.warning);
    } else {
      console.log("Repository rules loaded.");
    }

    console.log("");

    // Step 1: Collect Git changes
    const diff = await getStagedDiff(repoPath);

    if (!diff.trim()) {
      console.log("No staged changes found.");
      return;
    }

    console.log("Git changes collected.");

    // Step 2: Get changed file names
    const files = await getStagedFiles(repoPath);

    // Step 3: Build source context
    const contexts = await buildContext(files, repoPath);

    const contextText = contexts
      .map((file) => `FILE: ${file.filePath}\n${file.content}`)
      .join("\n\n");

    console.log("Code context collected.");

    // Step 4: Ask Gemini to review
    console.log("Sending changes to Gemini...");

    const review = await reviewCode(
      diff,
      contextText,
      auditTask,
      repositoryRules.content
    );

    // Step 5: Validate findings and calculate PASS/FAIL
    const result = validateReview(review);

    // Step 6: Display report
    formatReport(result);

    if (result.status === "FAIL") {
      process.exitCode = 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`\nAudit failed: ${message}`);
    process.exitCode = 1;
  }
});

program.parseAsync();
