import type { SquareEvent } from "@/lib/types";
import { hasFlag } from "@/lib/device";

const FEATURED = "00000000-0000-4000-8000-0000000000a1";
const SOON = "00000000-0000-4000-8000-0000000000a2";
const ENGLISH = "00000000-0000-4000-8000-0000000000a3";
const GLOBAL = "00000000-0000-4000-8000-0000000000a4";

function withLocalPresses(event: SquareEvent): SquareEvent {
  if (typeof window === "undefined") return event;
  return {
    ...event,
    intent_count: event.intent_count + (hasFlag("intent", event.id) ? 1 : 0),
    participation_count: event.participation_count + (hasFlag("presence", event.id) ? 1 : 0),
  };
}

const DEMO_TIMES = "inotalone-demo-times";

function demoTimes() {
  const now = Date.now();
  const fresh = {
    featured: new Date(now + 3 * 60 * 60 * 1000).toISOString(),
    soon: new Date(now + 75_000).toISOString(),
    english: new Date(now + 26 * 60 * 60 * 1000).toISOString(),
    global: new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString(),
    created: new Date(now).toISOString(),
  };
  if (typeof window === "undefined") return fresh;
  try {
    const stored = sessionStorage.getItem(DEMO_TIMES);
    if (stored) return JSON.parse(stored) as typeof fresh;
    sessionStorage.setItem(DEMO_TIMES, JSON.stringify(fresh));
  } catch {
    return fresh;
  }
  return fresh;
}

export function makeDemoEvents(): SquareEvent[] {
  const times = demoTimes();
  const created = times.created;
  const events: SquareEvent[] = [
    {
      id: FEATURED,
      room_code: "2024",
      title: "Тишина на одну секунду",
      preview: "В одну и ту же секунду нажимаем «Я здесь». Без имён и без ленты.",
      description:
        "Это демо главного события дня. Откройте страницу заранее, нажмите «Я в деле» и вернитесь к таймеру. В момент X кнопка станет «Я ЗДЕСЬ» ровно на 15 секунд. Площадь покажет, сколько людей оказались в этой секунде вместе с вами.",
      language: "ru",
      starts_at: times.featured,
      intent_count: 86,
      participation_count: 0,
      result_hash: null,
      is_featured: true,
      is_unlisted: false,
      hide_count_before: false,
      created_at: created,
      source: "demo",
    },
    {
      id: SOON,
      room_code: "0000",
      title: "Square check",
      preview: "A short demo that reaches moment X in about a minute, so you can try I AM HERE.",
      description:
        "Demo event for the 15-second window. Wait for the countdown, then press I AM HERE. The count and the SHA-256 seal update in this browser until the database is connected.\n\nДемо-событие, чтобы проверить кнопку «Я ЗДЕСЬ», не дожидаясь большого таймера.",
      language: "global",
      starts_at: times.soon,
      intent_count: 0,
      participation_count: 0,
      result_hash: null,
      is_featured: false,
      is_unlisted: false,
      hide_count_before: false,
      created_at: created,
      source: "demo",
    },
    {
      id: ENGLISH,
      room_code: "4242",
      title: "A minute we share",
      preview: "No profiles. One agreed minute. Press Count me in, then I am here.",
      description:
        "A quiet English-language gathering on the square. Share the link, add the minute to your calendar, and come back when the timer reaches zero. Fifteen seconds is the whole window.",
      language: "en",
      starts_at: times.english,
      intent_count: 24,
      participation_count: 0,
      result_hash: null,
      is_featured: false,
      is_unlisted: false,
      hide_count_before: false,
      created_at: created,
      source: "demo",
    },
    {
      id: GLOBAL,
      room_code: "8888",
      title: "One square, many cities",
      preview: "The same second in different time zones. Parallel events are welcome.",
      description:
        "A global demo. People can stand on the same square without sharing a language, a city, or a name. Bring your own event beside this one — the same five-minute slot can hold many gatherings.",
      language: "global",
      starts_at: times.global,
      intent_count: 11,
      participation_count: 0,
      result_hash: null,
      is_featured: false,
      is_unlisted: false,
      hide_count_before: false,
      created_at: created,
      source: "demo",
    },
  ];
  return events.map(withLocalPresses);
}
