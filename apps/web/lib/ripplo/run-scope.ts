import "server-only";
import { appendFile, mkdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const recordOrganization = async ({
  organizationId,
  runId,
}: {
  organizationId: string;
  runId: string;
}): Promise<void> => {
  await mkdir(scopeDirectory(), { recursive: true });
  await appendFile(scopeFile(runId), `${organizationId}\n`, "utf8");
};

export const readRunOrganizations = async (runId: string): Promise<ReadonlyArray<string>> => {
  const log = await readScopeFile(runId);

  return log.split("\n").filter((line) => line.length > 0);
};

export const clearRunScope = async (runId: string): Promise<void> => {
  await rm(scopeFile(runId), { force: true });
};

const readScopeFile = async (runId: string): Promise<string> => {
  try {
    return await readFile(scopeFile(runId), "utf8");
  } catch (error) {
    if (isFileNotFound(error)) return "";
    throw error;
  }
};

const isFileNotFound = (error: unknown): boolean =>
  error instanceof Error && "code" in error && error.code === "ENOENT";

const scopeDirectory = (): string => join(tmpdir(), "formbricks-ripplo-runs");

const scopeFile = (runId: string): string => join(scopeDirectory(), `${runId.replace(/[^\w-]/g, "_")}.jsonl`);
