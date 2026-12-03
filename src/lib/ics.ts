function icsStamp(iso: string) {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function buildAlarm(trigger: string, text: string) {
  return [
    "BEGIN:VALARM",
    `TRIGGER:${trigger}`,
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcs(text)}`,
    "END:VALARM",
  ];
}

export function downloadIcs(input: {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  url: string;
  locale?: string;
}) {
  const start = new Date(input.startsAt);
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const now = new Date();
  const isEn = input.locale === "en";

  const alarms: string[] = [];

  // 1. Утреннее напоминание в 09:00 в день события (если старт позже 10:30 утра и 09:00 ещё в будущем)
  const morning = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 9, 0, 0, 0);
  if (morning.getTime() > now.getTime() && start.getTime() - morning.getTime() >= 90 * 60 * 1000) {
    const morningText = isEn
      ? `Today: "${input.title}". We will remind you again 1 hour and 5 minutes before start.`
      : `Сегодня состоится «${input.title}». Ещё напомним за 1 час и за 5 минут до старта.`;
    alarms.push(...buildAlarm(`;VALUE=DATE-TIME:${icsStamp(morning.toISOString())}`, morningText));
  }

  // 2. За 1 час до начала
  if (start.getTime() - now.getTime() > 65 * 60 * 1000) {
    const hourText = isEn
      ? `1 hour left until "${input.title}". Final reminder will arrive 5 minutes before start.`
      : `Через 1 час старт «${input.title}». Последнее напоминание придёт за 5 минут до начала.`;
    alarms.push(...buildAlarm("-PT1H", hourText));
  }

  // 3. За 5 минут до начала
  const fiveMinText = isEn
    ? `5 minutes left until "${input.title}"! Open the event page now to catch the 15-second window.`
    : `Осталось 5 минут до «${input.title}»! Откройте страницу события заранее, чтобы успеть в 15-секундное окно.`;
  alarms.push(...buildAlarm("-PT5M", fiveMinText));

  const note = isEn
    ? `${input.description}\n\n15-second sync window at moment X.\n${input.url}`
    : `${input.description}\n\n15-секундное окно синхронного присутствия в момент X.\n${input.url}`;

  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//INOTALONE//Digital Square//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.id}@inotalone`,
    `DTSTAMP:${icsStamp(now.toISOString())}`,
    `DTSTART:${icsStamp(start.toISOString())}`,
    `DTEND:${icsStamp(end.toISOString())}`,
    `SUMMARY:${escapeIcs(`INOTALONE: ${input.title}`)}`,
    `DESCRIPTION:${escapeIcs(note.trim())}`,
    `URL:${escapeIcs(input.url)}`,
    ...alarms,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([body], { type: "text/calendar;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = `inotalone-${input.id}.ics`;
  link.click();
  URL.revokeObjectURL(href);
}
