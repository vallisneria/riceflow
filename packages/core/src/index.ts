import { CronExpressionParser } from 'cron-parser';
import { DateTime, IANAZone } from 'luxon';

type Reference = { createdAt: string } | { logicalDate: string };

export function interval(cron: string, zone: string, reference: Reference, outputTimezone = zone) {
  if (!IANAZone.isValidZone(zone)) throw new Error(`Invalid timezone: ${zone}`);
  if (outputTimezone !== zone && !IANAZone.isValidZone(outputTimezone)) {
    throw new Error(`Invalid outputTimezone: ${outputTimezone}`);
  }
  const fields = cron.trim().split(/\s+/);
  const fieldPattern = /^(?:[\d*,/-]|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|SUN|MON|TUE|WED|THU|FRI|SAT)+$/i;
  if (fields.length !== 5 || !fields.every(field => fieldPattern.test(field))) {
    throw new Error('Provide a five-field cron expression.');
  }

  const schedule = (cursor: DateTime) =>
    CronExpressionParser.parse(cron, { tz: zone, currentDate: cursor.toJSDate() });
  const local = (millis: number) => DateTime.fromMillis(millis, { zone });
  let start: DateTime;
  let end: DateTime;
  if ('logicalDate' in reference) {
    const value = reference.logicalDate;
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const withOffset = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/i;
    const requested = DateTime.fromISO(value, { zone });
    if (!requested.isValid || (!dateOnly && !withOffset.test(value))) {
      throw new Error('logical_date must be a valid YYYY-MM-DD date or ISO 8601 timestamp with an offset.');
    }
    // next() is exclusive. Include the requested instant if it is a boundary.
    const cursor = schedule(requested.minus({ seconds: 1 }));
    start = local(cursor.next().getTime());
    if (dateOnly && start.toISODate() !== value) {
      throw new Error(`No scheduled interval starts on ${value}.`);
    }
    if (!dateOnly && (start.toMillis() !== requested.toMillis() || /\.\d*[1-9]/.test(value))) {
      throw new Error(`logical_date ${value} must match a cron boundary in ${zone}.`);
    }
    end = local(cursor.next().getTime());
  } else {
    const run = DateTime.fromISO(reference.createdAt, { zone: 'utc' });
    if (!run.isValid) throw new Error('Invalid reference time.');
    // prev() is exclusive. Include a run created exactly on a cron boundary.
    const cursor = schedule(run.startOf('second').plus({ seconds: 1 }));
    end = local(cursor.prev().getTime());
    start = local(cursor.prev().getTime());
  }

  start = start.setZone(outputTimezone);
  end = end.setZone(outputTimezone);
  const timestamp = (t: DateTime) => t.toISO({ suppressMilliseconds: true })!;
  const ts = timestamp(start);
  return {
    logical_date: ts,
    data_interval_start: ts,
    data_interval_end: timestamp(end),
    ds: start.toISODate()!,
    ds_nodash: start.toFormat('yyyyMMdd'),
    ts,
    ts_nodash: start.toFormat("yyyyMMdd'T'HHmmss"),
  };
}
