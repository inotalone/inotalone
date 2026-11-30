"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers";
import { formatWhen } from "@/lib/format";
import { phaseOf } from "@/lib/time";
import type { SquareEvent } from "@/lib/types";

const languageKey = {
  ru: "langRu",
  en: "langEn",
  global: "langGlobal",
} as const;

export function EventCard({ event, now }: { event: SquareEvent; now: number | null }) {
  const { t, locale } = useI18n();
  const phase = now === null ? "before" : phaseOf(event.starts_at, now);
  const count = phase === "after" ? event.participation_count : event.intent_count;
  const showCount = !event.hide_count_before || phase !== "before";

  return (
    <Link
      href={`/event/${event.id}`}
      className="group flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-lg transition duration-200 hover:border-white/30 hover:shadow-xl"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.16em] text-silver">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-line px-2 py-0.5">{t[languageKey[event.language]]}</span>
          {phase === "live" ? <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-white">{t.liveNow}</span> : null}
          {event.source === "local" ? <span className="rounded-md border border-line px-2 py-0.5">{t.localBadge}</span> : null}
        </div>
        <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-xs text-silver">#{event.room_code}</span>
      </div>
      <h3 className="text-xl font-bold leading-snug text-fg group-hover:text-indigo-400 transition-colors">{event.title}</h3>
      <p className="mt-2.5 flex-1 text-sm leading-relaxed text-silver transition-all">{event.preview}</p>
      <div className="mt-5 flex items-end justify-between gap-3 border-t border-line/50 pt-4 text-sm">
        <time dateTime={event.starts_at} className="text-silver">{formatWhen(event.starts_at, locale)}</time>
        <span className="text-right">
          <span className="block text-2xl font-bold tabular-nums text-fg">
            {showCount ? count : "—"}
          </span>
          <span className="text-xs uppercase tracking-[0.14em] text-silver">
            {phase === "before" && event.hide_count_before ? t.signalBuilding : t.ready}
          </span>
        </span>
      </div>
    </Link>
  );
}
