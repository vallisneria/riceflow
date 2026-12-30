import * as core from '@actions/core';
import { interval } from '@riceflow/core';

async function creationTime(): Promise<string> {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
  const response = await fetch(
    `${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`,
    {
      headers: { Authorization: `Bearer ${core.getInput('token', { required: true })}` },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok) {
    throw new Error(`Cannot read workflow run (HTTP ${response.status}). Check actions: read permission.`);
  }
  const run = await response.json() as { created_at: string };
  return run.created_at;
}

async function main() {
  const cron = core.getInput('cron', { required: true });
  const zone = core.getInput('timezone') || 'UTC';
  const logicalDate = core.getInput('logical_date');
  const outputs = interval(cron, zone, logicalDate
    ? { logicalDate }
    : { createdAt: await creationTime() });
  for (const [key, value] of Object.entries(outputs)) core.setOutput(key, value);
}

main().catch(error => core.setFailed(error instanceof Error ? error.message : String(error)));
