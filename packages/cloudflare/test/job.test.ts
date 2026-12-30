import assert from 'node:assert/strict';
import test from 'node:test';
import { defineJob, interval } from '../src/index.ts';

const controller = { cron: '0 15 * * *', scheduledTime: Date.parse('2026-01-01T15:00Z') };
const ctx = { waitUntil() {}, passThroughOnException() {} };

test('defineJob formats all context fields and forwards Worker arguments', async () => {
  const env = { bucket: 'events' };
  let called = false;
  const job = defineJob<typeof env>({
    outputTimezone: 'Asia/Seoul',
    async run(context, bindings, execution) {
      assert.equal(bindings, env);
      assert.equal(execution, ctx);
      assert.deepEqual(context, {
        logical_date: '2026-01-01T00:00:00+09:00',
        data_interval_start: '2026-01-01T00:00:00+09:00',
        data_interval_end: '2026-01-02T00:00:00+09:00',
        ds: '2026-01-01',
        ds_nodash: '20260101',
        ts: '2026-01-01T00:00:00+09:00',
        ts_nodash: '20260101T000000',
      });
      called = true;
    },
  });
  await job.scheduled(controller, env, ctx);
  assert.ok(called);
});

test('defaults to UTC and propagates asynchronous run failures', async () => {
  const job = defineJob({
    async run(context) {
      assert.deepEqual(context, interval(controller));
      assert.equal(context.logical_date, '2025-12-31T15:00:00Z');
      throw new Error('job failed');
    },
  });
  await assert.rejects(job.scheduled(controller, {}, ctx), /job failed/);
});

test('a DST change affects each output offset independently of the UTC schedule', () => {
  const run = interval(
    { cron: '0 0 * * *', scheduledTime: Date.parse('2026-03-09T00:00Z') },
    { outputTimezone: 'America/New_York' },
  );
  assert.equal(run.data_interval_start, '2026-03-07T19:00:00-05:00');
  assert.equal(run.data_interval_end, '2026-03-08T20:00:00-04:00');
});

test('invalid output timezone rejects the scheduled event before run', async () => {
  const job = defineJob({ outputTimezone: 'Asia/Invalid', run: () => assert.fail() });
  await assert.rejects(job.scheduled(controller, {}, ctx), /Invalid outputTimezone/);
});
