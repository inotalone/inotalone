"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers";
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
  const showCount = !event.hide_count_before || phase !== "before";

  const previewText =
    event.preview?.trim() ||
    (event.description?.trim() ? `${event.description.trim().slice(0, 140)}...` : "");

  return (
    <Link
      href={`/event/${event.id}`}
      className="group card-rim flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-lg transition-all duration-300 hover:border-[#6366F1]/60 hover:shadow-[0_0_25px_rgba(99,102,241,0.18)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.16em] text-silver">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-line px-2 py-0.5">{t[languageKey[event.language]]}</span>
          {phase === "live" ? <span className="rounded-md bg-[#6366F1] px-2 py-0.5 text-white">{t.liveNow}</span> : null}
          {event.source === "local" ? <span className="rounded-md border border-line px-2 py-0.5">{t.localBadge}</span> : null}
        </div>
        <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-xs text-silver">#{event.room_code}</span>
      </div>
      <h3 className="text-xl font-bold leading-snug text-fg transition-colors group-hover:text-[#6366F1]">
        {event.title}
      </h3>
      {previewText ? (
        <p
          style={{ color: "#38BDF8" }}
          className="mt-2.5 flex-1 text-sm font-medium leading-relaxed line-clamp-3"
        >
          {previewText}
        </p>
      ) : (
        <div className="flex-1" />
      )}
      <div className="mt-5 flex items-end justify-between gap-3 border-t border-line/50 pt-4 text-sm">
        <time dateTime={event.starts_at} className="text-base sm:text-lg font-bold text-fg tracking-tight">
          {new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ru-RU", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(event.starts_at))}
        </time>

        {phase === "before" ? (
          <span className="text-right">
            <span className="block text-2xl font-bold tabular-nums text-fg">
              {showCount ? event.intent_count : "—"}
            </span>
            <span className="text-xs uppercase tracking-[0.14em] text-silver">
              {event.hide_count_before ? t.signalBuilding : t.ready}
            </span>
          </span>
        ) : (
          <div className="flex items-end gap-4 text-right">
            <span>
              <span className="block text-xl font-bold tabular-nums text-silver">
                {event.intent_count}
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-silver">
                {t.ready}
              </span>
            </span>
            <span>
              <span className="block text-2xl font-bold tabular-nums text-[#6366F1]">
                {event.participation_count}
              </span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-silver">
                {locale === "en" ? "Participated" : "Участвовали"}
              </span>
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
