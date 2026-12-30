import { interval as coreInterval } from '@riceflow/core';

type Trigger = { cron: string; scheduledTime: number };
type OutputOptions = { outputTimezone?: string };
type WorkerContext = {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
};

export type JobContext = ReturnType<typeof coreInterval>;

export function defineJob<Env = unknown, Ctx = WorkerContext>({
  outputTimezone,
  run,
}: OutputOptions & {
  run(context: JobContext, env: Env, ctx: Ctx): void | Promise<void>;
}) {
  return {
    async scheduled(controller: Trigger, env: Env, ctx: Ctx) {
      await run(interval(controller, { outputTimezone }), env, ctx);
    },
  };
}

export function interval(controller: Trigger, { outputTimezone = 'UTC' }: OutputOptions = {}) {
  const fields = controller.cron.trim().split(/\s+/);
  if (fields.length === 5) {
    // Workers numbers Sunday through Saturday 1–7; cron-parser uses 0–6.
    // Translate range endpoints, leaving step sizes after "/" intact.
    fields[4] = fields[4].replace(/(^|[,-])(\d+)/g, (_, prefix, day) => {
      if (day < 1 || day > 7) throw new Error('Expected a weekday from 1 to 7.');
      return prefix + (Number(day) - 1);
    });
    // cron-parser ends open steps at 7 (another Sunday). Workers stops at Saturday.
    fields[4] = fields[4].replace(/(^|,)(\d+|[a-z]{3})\//gi, '$1$2-6/');
  }
  const createdAt = new Date(controller.scheduledTime).toISOString();
  return coreInterval(fields.join(' '), 'UTC', { createdAt }, outputTimezone);
}
