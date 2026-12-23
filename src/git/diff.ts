import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function assertGitRepository(repoPath: string): Promise<void> {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["rev-parse", "--is-inside-work-tree"],
      {
        cwd: repoPath,
        encoding: "utf8",
      }
    );

    if (stdout.trim() !== "true") {
      throw new Error(`Path is not a Git repository: ${repoPath}`);
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith("Path is not a Git repository")
    ) {
      throw error;
    }

    throw new Error(`Path is not a Git repository: ${repoPath}`);
  }
}

export async function getStagedDiff(repoPath: string): Promise<string> {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["diff", "--cached", "--no-ext-diff"],
      {
        cwd: repoPath,
        maxBuffer: 10 * 1024 * 1024,
        encoding: "utf8",
      }
    );

    return stdout;
  } catch (error) {
    throw new Error(
      `Failed to collect Git changes: ${String(error)}`
    );
  }
}

export async function getStagedFiles(repoPath: string): Promise<string[]> {
  try {
    const { stdout } = await execFileAsync(
      "git",
      ["diff", "--cached", "--name-only", "--no-ext-diff"],
      {
        cwd: repoPath,
        maxBuffer: 10 * 1024 * 1024,
        encoding: "utf8",
      }
    );

    return stdout
      .split("\n")
      .map((file) => file.trim())
      .filter((file) => file.length > 0);
  } catch (error) {
    throw new Error(
      `Failed to collect staged files: ${String(error)}`
    );
  }
}
