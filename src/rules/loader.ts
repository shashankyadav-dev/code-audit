import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export const RULES_RELATIVE_PATH = path.join(".code-audit", "rules.md");
export const MAX_RULES_FILE_BYTES = 256 * 1024;

export interface LoadedRepositoryRules {
  content: string;
  loaded: boolean;
  warning?: string;
}

function isNotFoundError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
  );
}

export async function loadRepositoryRules(
  repoPath: string
): Promise<LoadedRepositoryRules> {
  const rulesPath = path.resolve(repoPath, RULES_RELATIVE_PATH);

  let fileStats;

  try {
    fileStats = await stat(rulesPath);
  } catch (error) {
    if (isNotFoundError(error)) {
      return {
        content: "",
        loaded: false,
        warning: `Repository rules file not found: ${rulesPath}. Continuing with standard checks.`,
      };
    }

    throw new Error(
      `Unable to read repository rules file: ${rulesPath}`
    );
  }

  if (!fileStats.isFile()) {
    throw new Error(
      `Repository rules path is not a file: ${rulesPath}`
    );
  }

  if (fileStats.size > MAX_RULES_FILE_BYTES) {
    throw new Error(
      `Repository rules file exceeds the ${MAX_RULES_FILE_BYTES} byte limit: ${rulesPath}`
    );
  }

  try {
    const content = await readFile(rulesPath, "utf8");

    return {
      content,
      loaded: true,
    };
  } catch {
    throw new Error(
      `Unable to read repository rules file: ${rulesPath}`
    );
  }
}
