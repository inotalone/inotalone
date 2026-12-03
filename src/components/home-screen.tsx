"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Countdown } from "@/components/countdown";
import { EventCard } from "@/components/event-card";
import { useI18n } from "@/components/providers";
import { SunLoader } from "@/components/sun-loader";
import { useNow } from "@/components/use-now";
import { loadEvents } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";
import { phaseOf } from "@/lib/time";
import type { EventsLoad, SquareEvent } from "@/lib/types";
import { buttonPrimary } from "@/lib/ui";

const MAX_FEATURED_SLIDES = 5;

function matches(event: SquareEvent, query: string) {
  const haystack = `${event.title} ${event.preview} ${event.description} ${event.room_code}`.toLowerCase();
  return haystack.includes(query);
}

function utcDayKey(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function pickFeaturedList(events: SquareEvent[], now: number): SquareEvent[] {
  const open = events.filter((event) => phaseOf(event.starts_at, now) !== "after");
  if (open.length === 0) {
    const latestPast = [...events].sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at))[0];
    return latestPast ? [latestPast] : [];
  }

  const sortedByTime = [...open].sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const targetDay = utcDayKey(sortedByTime[0].starts_at);

  const dayEvents = open
    .filter((event) => utcDayKey(event.starts_at) === targetDay)
    .sort((a, b) => {
      if (b.intent_count !== a.intent_count) return b.intent_count - a.intent_count;
      return +new Date(a.starts_at) - +new Date(b.starts_at);
    });

  return dayEvents.slice(0, MAX_FEATURED_SLIDES);
}

function SwipeFingerHint({ locale, alwaysShow = false }: { locale: string; alwaysShow?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 text-xs text-silver ${alwaysShow ? "" : "sm:hidden"}`}>
      <span>{locale === "en" ? "Swipe" : "Листайте"}</span>
      <span className="inline-flex animate-pulse items-center text-[#38BDF8]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
          <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" />
          <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
          <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" />
          <path d="M7 2H3m0 0 2-2M3 2l2 2" />
        </svg>
      </span>
    </div>
  );
}
export function HomeScreen() {
  const { t, locale } = useI18n();
  const now = useNow();
  const [load, setLoad] = useState<EventsLoad | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"time" | "people">("time");
  const [langFilter, setLangFilter] = useState<"all" | "ru" | "en" | "global">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "upcoming" | "past">("all");
  const [introOpen, setIntroOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  useEffect(() => {
    document.title = `${t.square} — INOTALONE`;
  }, [t.square]);

  useEffect(() => {
    let stop = false;
    const refresh = () => {
      loadEvents().then((result) => {
        if (!stop) setLoad(result);
      });
    };
    refresh();
    window.addEventListener("inotalone-sync", refresh);
    const supabase = getSupabase();
    const channel = supabase
      ?.channel("events-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, refresh)
      .subscribe();
    const poll = window.setInterval(refresh, 15000);
    return () => {
      stop = true;
      window.removeEventListener("inotalone-sync", refresh);
      window.clearInterval(poll);
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, []);

  const events = load?.events ?? [];
  const clock = now ?? 0;
  const featuredList = useMemo(
    () => (load && now !== null ? pickFeaturedList(events, clock) : []),
    [load, events, now, clock]
  );
  const featuredIds = useMemo(() => new Set(featuredList.map((e) => e.id)), [featuredList]);

  const needle = query.trim().toLowerCase();
  const visibleFeatured = useMemo(
    () => featuredList.filter((event) => !needle || matches(event, needle)),
    [featuredList, needle]
  );

  const rest = useMemo(() => {
    if (statusFilter === "past") return [];
    const list = events.filter((event) => {
      if (featuredIds.has(event.id)) return false;
      if (now !== null && phaseOf(event.starts_at, clock) === "after") return false;
      if (langFilter !== "all" && event.language !== langFilter) return false;
      if (needle && !matches(event, needle)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "people" && b.intent_count !== a.intent_count) return b.intent_count - a.intent_count;
      return +new Date(a.starts_at) - +new Date(b.starts_at);
    });
  }, [events, featuredIds, now, clock, langFilter, statusFilter, needle, sort]);

  const past = useMemo(() => {
    if (statusFilter === "upcoming") return [];
    const list = events.filter((event) => {
      if (featuredIds.has(event.id)) return false;
      if (now === null || phaseOf(event.starts_at, clock) !== "after") return false;
      if (langFilter !== "all" && event.language !== langFilter) return false;
      if (needle && !matches(event, needle)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "people") {
        const diff = Math.max(b.participation_count, b.intent_count) - Math.max(a.participation_count, a.intent_count);
        if (diff !== 0) return diff;
      }
      return +new Date(b.starts_at) - +new Date(a.starts_at);
    });
  }, [events, featuredIds, now, clock, langFilter, statusFilter, needle, sort]);

  const isSearching = Boolean(needle || langFilter !== "all" || statusFilter === "past");
  const isArchiveExpanded = archiveOpen || isSearching;
  const people = events.reduce((sum, event) => sum + Math.max(event.intent_count, event.participation_count), 0);

  const shortIntro =
    locale === "en"
      ? "An anonymous, independent consensus tool. Create your own event to capture real consensus on any question..."
      : "Анонимный независимый инструмент консенсуса. Создайте собственное событие, чтобы зафиксировать реальный консенсус по любому вопросу...";
      return (
        <div className="flex flex-col gap-4 sm:gap-6">
          <section className="card-rim rounded-2xl border border-line bg-card px-4 py-3 text-xs leading-relaxed text-silver sm:text-sm">
            <div className="sm:hidden">
              {!introOpen ? (
                <p>
                  {shortIntro}{" "}
                  <button
                    type="button"
                    onClick={() => setIntroOpen(true)}
                    className="font-semibold text-[#6366F1] hover:underline"
                  >
                    {locale === "en" ? "Expand ▼" : "Развернуть ▼"}
                  </button>
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  <p>
                    {t.homeIntro}{" "}
                    <Link
                      href="/about"
                      className="font-medium text-fg underline decoration-line underline-offset-4 hover:text-[#6366F1]"
                    >
                      {locale === "ru" ? "О проекте →" : "About →"}
                    </Link>
                  </p>
                  <div>
                    <button
                      type="button"
                      onClick={() => setIntroOpen(false)}
                      className="font-semibold text-[#6366F1] hover:underline"
                    >
                      {locale === "en" ? "Hide ▲" : "Свернуть ▲"}
                    </button>
                  </div>
                </div>
              )}
            </div>
    
            <div className="hidden sm:block">
              {t.homeIntro}{" "}
              <Link href="/about" className="font-medium text-fg underline decoration-line underline-offset-4 hover:text-[#6366F1]">
                {locale === "ru" ? "О проекте →" : "About →"}
              </Link>
            </div>
          </section>
    
          {!load ? <SunLoader locale={locale} /> : null}
    
          {visibleFeatured.length > 0 ? (
            <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0">
              {visibleFeatured.map((item, idx) => {
                const itemPhase = now !== null ? phaseOf(item.starts_at, clock) : "before";
                const isUrgent =
                  now !== null &&
                  new Date(item.starts_at).getTime() - now <= 60000 &&
                  new Date(item.starts_at).getTime() - now > 0;
    
                return (
                  <section
                    key={item.id}
                    className={`card-rim shrink-0 snap-center rounded-2xl border border-line bg-card p-4 sm:p-6 ${
                      visibleFeatured.length > 1 ? "w-[92vw] max-w-4xl sm:w-[92%]" : "w-full"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs uppercase tracking-[0.2em] text-silver">
                        {t.featured}
                        {visibleFeatured.length > 1 ? ` · #${idx + 1}/${visibleFeatured.length}` : ""}
                      </p>
                      {visibleFeatured.length > 1 ? <SwipeFingerHint locale={locale} alwaysShow /> : null}
                    </div>
    
                    <h1 className="mt-2.5 font-display text-3xl leading-tight text-fg sm:mt-3 sm:text-6xl">{item.title}</h1>
                    {item.preview ? (
                      <p className="mt-3 max-w-3xl text-sm font-semibold leading-relaxed text-[#38BDF8] sm:mt-4 sm:text-base">
                        {item.preview}
                      </p>
                    ) : null}
                    <p className="mt-2.5 text-xs text-fg sm:mt-3 sm:text-sm">{formatWhen(item.starts_at, locale)}</p>
                    <div className="mt-4 sm:mt-5">
                  {itemPhase === "before" ? (
                    <>
                      <Countdown startsAt={item.starts_at} now={now} labels={t} />
                      <p className={`mt-3 text-xs leading-relaxed transition-opacity sm:text-sm ${isUrgent ? "animate-pulse" : ""}`}>
                        <span className="mr-1 font-bold text-fg">
                          {locale === "ru" ? "Внимание:" : "Attention:"}
                        </span>
                        <span className="text-[#6366F1]">
                          {locale === "en"
                            ? "once the countdown ends, a 15-second window will open—get ready in advance to tap the button and seal your presence."
                            : "по окончании обратного отсчёта откроется окно с 15-секундным интервалом — приготовьтесь заранее нажать на кнопку, чтобы зафиксировать своё присутствие."}
                        </span>
                      </p>
                    </>
                  ) : (
                    <p className="rounded-xl border border-line px-4 py-6 text-center text-2xl font-bold">
                      {itemPhase === "live" ? t.liveNow : t.windowClosed}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm text-silver">
                    <span className="mr-2 text-2xl font-bold tabular-nums text-fg sm:text-3xl">
                      {itemPhase === "before" ? item.intent_count : item.participation_count}
                    </span>
                    {itemPhase === "before" ? t.ready : t.hereNow}
                  </p>
                  <Link href={`/event/${item.id}`} className={`${buttonPrimary} w-full sm:w-auto`}>
                    {t.openEvent}
                  </Link>
                </div>
              </section>
            );
          })}
        </div>
      ) : null}

      <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-3 py-2.5 sm:px-5 sm:py-4">
          <div className="min-w-0 pr-1">
            <p className="truncate text-[10px] uppercase tracking-[0.14em] text-silver sm:text-xs">{t.totalEvents}</p>
            <p className="truncate text-[11px] text-silver/70 sm:text-xs">{t.liveCount}</p>
          </div>
          <p className="shrink-0 text-xl font-bold tabular-nums sm:text-3xl">{load ? events.length : "—"}</p>
        </article>
        <article className="card-rim flex items-center justify-between rounded-2xl border border-line bg-card px-3 py-2.5 sm:px-5 sm:py-4">
          <div className="min-w-0 pr-1">
            <p className="truncate text-[10px] uppercase tracking-[0.14em] text-silver sm:text-xs">{t.totalPeople}</p>
            <p className="truncate text-[11px] text-silver/70 sm:text-xs">{t.liveCount}</p>
          </div>
          <p className="shrink-0 text-xl font-bold tabular-nums sm:text-3xl">{load ? people : "—"}</p>
        </article>
      </section>

      <section className="flex flex-col gap-4">
        {statusFilter !== "past" ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl sm:text-3xl">
                {locale === "en" ? "Upcoming events" : "Предстоящие события"}
              </h2>
              <SwipeFingerHint locale={locale} />
            </div>

            {rest.length > 0 ? (
              <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
                {rest.map((event) => (
                  <div key={event.id} className="w-[86vw] max-w-[360px] shrink-0 snap-center sm:w-auto sm:max-w-none">
                    <EventCard event={event} now={now} />
                  </div>
                ))}
              </div>
            ) : load ? (
              needle || langFilter !== "all" ? (
                <p className="text-silver">{t.noMatch}</p>
              ) : (
                <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
                  <div className="card-rim flex min-h-[200px] w-[86vw] max-w-[360px] shrink-0 snap-center flex-col justify-between rounded-2xl border border-dashed border-line bg-card/60 p-5 sm:w-auto sm:max-w-none">
                    <p className="text-sm leading-relaxed text-silver">
                      {locale === "en"
                        ? "Want to gather people around your own question or moment?"
                        : "Хотите собрать людей вокруг своего вопроса или момента?"}
                    </p>
                    <Link href="/create" className={`${buttonPrimary} mt-4 w-full text-sm`}>
                      + {t.create}
                    </Link>
                  </div>
                </div>
              )
            ) : null}
          </>
        ) : null}

        <div className="grid gap-3 pt-1 sm:grid-cols-12">
          <label className="text-sm text-silver sm:col-span-5">
            {t.search}
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            />
          </label>
          <label className="text-sm text-silver sm:col-span-2">
            {locale === "en" ? "Status" : "Статус"}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | "upcoming" | "past")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="all">{locale === "en" ? "All" : "Все"}</option>
              <option value="upcoming">{locale === "en" ? "Upcoming" : "Грядущие"}</option>
              <option value="past">{locale === "en" ? "Past" : "Прошедшие"}</option>
            </select>
          </label>
          <label className="text-sm text-silver sm:col-span-2">
            {locale === "en" ? "Language" : "Язык"}
            <select
              value={langFilter}
              onChange={(event) => setLangFilter(event.target.value as "all" | "ru" | "en" | "global")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="all">{locale === "en" ? "All" : "Все"}</option>
              <option value="ru">{t.langRu}</option>
              <option value="en">{t.langEn}</option>
              <option value="global">{t.langGlobal}</option>
            </select>
          </label>
          <label className="text-sm text-silver sm:col-span-3">
            {locale === "en" ? "Sort" : "Сортировка"}
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as "time" | "people")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="time">{locale === "en" ? "By time" : "По времени"}</option>
              <option value="people">{locale === "en" ? "By readiness" : "По готовности"}</option>
            </select>
          </label>
        </div>
      </section>

      {past.length > 0 ? (
        <section className="card-rim rounded-2xl border border-line bg-card p-4">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="font-display text-lg text-fg sm:text-xl">
              {locale === "en" ? `Events archive (${past.length})` : `Архив событий (${past.length})`}
            </span>
            <span className="text-xs font-semibold text-[#6366F1]">
              {isArchiveExpanded ? (locale === "en" ? "Hide ▲" : "Свернуть ▲") : (locale === "en" ? "Expand ▼" : "Развернуть ▼")}
            </span>
          </button>

          {isArchiveExpanded ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {past.map((event) => (
                <EventCard key={event.id} event={event} now={now} />
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
    