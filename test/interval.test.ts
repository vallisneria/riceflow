import assert from 'node:assert/strict';
import test from 'node:test';
import { interval } from '../src/interval.ts';

const daily = '0 0 * * *';

test('exact and delayed UTC runs select the same completed day', () => {
  for (const createdAt of ['2024-03-01T00:00:00Z', '2024-03-01T00:16:52Z']) {
    assert.deepEqual(interval(daily, 'UTC', { createdAt }), {
      logical_date: '2024-02-29T00:00:00Z',
      data_interval_start: '2024-02-29T00:00:00Z',
      data_interval_end: '2024-03-01T00:00:00Z',
      ds: '2024-02-29',
      ds_nodash: '20240229',
      ts: '2024-02-29T00:00:00Z',
      ts_nodash: '20240229T000000',
    });
  }
});

test('Seoul backfill matches scheduled execution', () => {
  const backfill = interval(daily, 'Asia/Seoul', { logicalDate: '2026-01-01' });
  assert.equal(backfill.logical_date, '2026-01-01T00:00:00+09:00');
  assert.equal(backfill.data_interval_end, '2026-01-02T00:00:00+09:00');
  assert.deepEqual(backfill, interval(daily, 'Asia/Seoul', { createdAt: '2026-01-01T15:02:00Z' }));
});

test('local midnight follows DST', () => {
  const result = interval(daily, 'America/New_York', { logicalDate: '2026-03-08' });
  assert.equal(result.logical_date, '2026-03-08T00:00:00-05:00');
  assert.equal(result.data_interval_end, '2026-03-09T00:00:00-04:00');
});

test('backfill selects the first matching time of the day', () => {
  const result = interval('15 8,12 * * *', 'UTC', { logicalDate: '2026-01-01' });
  assert.equal(result.logical_date, '2026-01-01T08:15:00Z');
  assert.equal(result.data_interval_end, '2026-01-01T12:15:00Z');
});

test('timestamp backfills select an exact hourly interval in the schedule zone', () => {
  const hourly = (logicalDate: string) => interval('0 * * * *', 'Asia/Seoul', { logicalDate });
  const result = hourly('2026-01-01T14:00:00+09:00');
  assert.deepEqual(result, {
    logical_date: '2026-01-01T14:00:00+09:00',
    data_interval_start: '2026-01-01T14:00:00+09:00',
    data_interval_end: '2026-01-01T15:00:00+09:00',
    ds: '2026-01-01',
    ds_nodash: '20260101',
    ts: '2026-01-01T14:00:00+09:00',
    ts_nodash: '20260101T140000',
  });
  assert.deepEqual(hourly('2026-01-01T05:00:00Z'), result);
  assert.equal(hourly('2026-01-01T16:00:00Z').ds, '2026-01-02');
  assert.throws(() => hourly('2026-01-01T14:30:00+09:00'), /cron boundary/);
  assert.throws(() => hourly('2026-01-01T14:00:00.0001Z'), /cron boundary/);
  assert.throws(() => hourly('2026-01-01T14:00:00'), /offset/);
});

test('invalid or unscheduled dates and invalid settings fail', () => {
  const reference = { logicalDate: '2026-01-02' };
  assert.throws(() => interval('0 0 1 * *', 'UTC', reference), /No scheduled/);
  assert.throws(() => interval(daily, 'Asia/Invalid', reference), /timezone/);
  assert.throws(() => interval('0 0 * *', 'UTC', reference), /five-field/);
  assert.throws(() => interval(daily, 'UTC', { logicalDate: '2026-02-29' }), /YYYY-MM-DD/);
});
