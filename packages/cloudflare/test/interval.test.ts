import assert from 'node:assert/strict';
import test from 'node:test';
import { interval } from '../src/index.ts';

test('uses the scheduled time as the interval end in UTC', () => {
  const run = interval({ cron: '0 * * * *', scheduledTime: Date.parse('2026-01-01T00:00Z') });
  assert.equal(run.data_interval_start, '2025-12-31T23:00:00Z');
  assert.equal(run.data_interval_end, '2026-01-01T00:00:00Z');
});

test('Workers weekdays 2-6 match Monday through Friday', () => {
  const scheduledTime = Date.parse('2026-01-05T00:00Z');
  const run = interval({ cron: '0 0 * * 2-6', scheduledTime });
  assert.deepEqual(run, interval({ cron: '0 0 * * MON-FRI', scheduledTime }));
  assert.equal(run.ds, '2026-01-02');
});
