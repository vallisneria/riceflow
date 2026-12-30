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

test('weekday steps stop at Saturday without wrapping to Sunday', () => {
  const scheduledTime = Date.parse('2026-01-05T00:00Z'); // Monday
  const run = (days: string) => interval({ cron: `0 0 * * ${days}`, scheduledTime });
  const expected = run('2,4,6');
  assert.equal(expected.ds, '2026-01-02'); // Friday
  for (const days of ['2/2', 'mon/2', '2-7/2', '2,4/2']) {
    assert.deepEqual(run(days), expected, days);
  }
});
