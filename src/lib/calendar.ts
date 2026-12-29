/** A day as "2026-01-31", in a timezone; the reader's own when it is left out. */
export const dayOf = (moment: Date | string, timeZone?: string) =>
  new Date(moment).toLocaleDateString('en-CA', { timeZone });

/** `days` after a day, both as "2026-01-31". */
export const addDays = (day: string, days: number) => {
  const moment = new Date(`${day}T12:00:00Z`);
  moment.setUTCDate(moment.getUTCDate() + days);
  return moment.toISOString().slice(0, 10);
};

/** The six weeks around a month, "2026-01", from the weekday its language starts on. */
export const weeksOf = (month: string, firstWeekday: number): string[][] => {
  const first = `${month}-01`;
  const lead = (new Date(`${first}T12:00:00Z`).getUTCDay() - firstWeekday + 7) % 7;
  const weeks = Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_day, day) => addDays(first, week * 7 + day - lead)),
  );
  return weeks.filter((week) => week.some((day) => day.startsWith(month)));
};

/** Saturday where Arabic is read, Monday elsewhere. */
export const firstWeekdayOf = (language: string) => (language === 'ar' ? 6 : 1);

export type Appointment = { title: string; place: string; startsAt: string; endsAt: string };

/** An .ics file, which every calendar app opens. */
export const toIcs = ({ title, place, startsAt, endsAt }: Appointment, uid: string) => {
  const stamp = (moment: string | Date) => new Date(moment).toISOString().replace(/[-:]|\.\d+/g, '');
  const text = (value: string) => value.replace(/[\\;,]/g, String.raw`\$&`).replaceAll('\n', String.raw`\n`);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Halfpast//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@halfpast`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(startsAt)}`,
    `DTEND:${stamp(endsAt)}`,
    `SUMMARY:${text(title)}`,
    `LOCATION:${text(place)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};
