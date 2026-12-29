import { describe, expect, it } from 'vitest';

import { addDays, dayOf, toIcs, weeksOf } from './calendar';

describe('the calendar', () => {
  it('counts days across months and years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });

  it('lays a month out in weeks', () => {
    const weeks = weeksOf('2026-08', 1);
    expect(weeks).toHaveLength(6);
    expect(weeks[0]?.[0]).toBe('2026-07-27');
    expect(weeksOf('2026-02', 0)).toHaveLength(4);
  });

  it('knows that one moment is two days', () => {
    expect(dayOf('2026-01-31T23:30:00Z', 'UTC')).toBe('2026-01-31');
    expect(dayOf('2026-01-31T23:30:00Z', 'Asia/Tokyo')).toBe('2026-02-01');
  });

  it('writes a file that calendars open', () => {
    const file = toIcs(
      {
        title: 'Hello, you; me',
        place: 'Room 1\nUpstairs',
        startsAt: '2026-01-31T10:00:00Z',
        endsAt: '2026-01-31T10:30:00Z',
      },
      'x',
    );
    expect(file).toContain('DTSTART:20260131T100000Z\r\n');
    expect(file).toContain(String.raw`SUMMARY:Hello\, you\; me`);
    expect(file).toContain(String.raw`LOCATION:Room 1\nUpstairs`);
  });
});
