
import { readFile } from "node:fs/promises";
import path from "node:path";

export interface FileContext {
  filePath: string;
  content: string;
}

function isSensitiveFile(filePath: string): boolean {
  const baseName = path.basename(filePath).toLowerCase();

  return (
    baseName === ".env" ||
    baseName.startsWith(".env.") ||
    baseName.endsWith(".pem") ||
    baseName === "credentials.json" ||
    baseName === "id_rsa" ||
    baseName === "id_ed25519"
  );
}

export async function buildContext(
  filePaths: string[],
  repoPath: string
): Promise<FileContext[]> {
  const contexts: FileContext[] = [];

  for (const filePath of filePaths) {
    if (isSensitiveFile(filePath)) {
      console.warn(`Skipped sensitive file: ${filePath}`);
      continue;
    }

    const absolutePath = path.resolve(repoPath, filePath);

    try {
      const content = await readFile(absolutePath, "utf8");

      contexts.push({
        filePath,
        content,
      });
    } catch {
      console.warn(`Could not read file: ${filePath}`);
    }
  }

  return contexts;
}
