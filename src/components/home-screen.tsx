"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Countdown } from "@/components/countdown";
import { EventCard } from "@/components/event-card";
import { useI18n } from "@/components/providers";
import { useNow } from "@/components/use-now";
import { loadEvents } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";
import { phaseOf } from "@/lib/time";
import type { EventsLoad, SquareEvent } from "@/lib/types";
import { buttonPrimary } from "@/lib/ui";

function matches(event: SquareEvent, query: string) {
  const haystack = `${event.title} ${event.preview} ${event.description} ${event.room_code}`.toLowerCase();
  return haystack.includes(query);
}

function pickFeatured(events: SquareEvent[], now: number) {
  const open = events.filter((event) => phaseOf(event.starts_at, now) !== "after");
  return (
    open.find((event) => event.is_featured) ??
    [...open].sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at))[0] ??
    [...events].sort((a, b) => +new Date(b.starts_at) - +new Date(a.starts_at))[0] ??
    null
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
  const featured = useMemo(() => (load && now !== null ? pickFeatured(events, clock) : null), [load, events, now, clock]);
  const needle = query.trim().toLowerCase();
  const featuredVisible = featured ? !needle || matches(featured, needle) : false;

  const rest = useMemo(() => {
    if (statusFilter === "past") return [];
    const list = events.filter((event) => {
      if (featured && event.id === featured.id) return false;
      if (now !== null && phaseOf(event.starts_at, clock) === "after") return false;
      if (langFilter !== "all" && event.language !== langFilter) return false;
      if (needle && !matches(event, needle)) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sort === "people" && b.intent_count !== a.intent_count) return b.intent_count - a.intent_count;
      return +new Date(a.starts_at) - +new Date(b.starts_at);
    });
  }, [events, featured, now, clock, langFilter, statusFilter, needle, sort]);

  const past = useMemo(() => {
    if (statusFilter === "upcoming") return [];
    const list = events.filter((event) => {
      if (event.source === "local") return false;
      if (featured && event.id === featured.id) return false;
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
  }, [events, featured, now, clock, langFilter, statusFilter, needle, sort]);

  const isSearching = Boolean(needle || langFilter !== "all" || statusFilter === "past");
  const isArchiveExpanded = archiveOpen || isSearching;

  const people = events.reduce((sum, event) => sum + Math.max(event.intent_count, event.participation_count), 0);
  const featuredPhase = featured && now !== null ? phaseOf(featured.starts_at, clock) : "before";
  return (
    <div className="flex flex-col gap-8">
      <section className="card-rim rounded-2xl border border-line bg-card p-4 text-sm leading-relaxed text-silver">
        {t.homeIntro}{" "}
        <Link href="/about" className="font-medium text-fg underline decoration-line underline-offset-4 hover:text-[#6366F1]">
          {locale === "ru" ? "О проекте →" : "About →"}
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="card-rim rounded-2xl border border-line bg-card p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-silver">{t.liveCount}</p>
          <p className="mt-2 text-4xl font-bold tabular-nums">{load ? events.length : "—"}</p>
          <p className="mt-1 text-sm text-silver">{t.totalEvents}</p>
        </article>
        <article className="card-rim rounded-2xl border border-line bg-card p-4">
          <p className="text-xs uppercase tracking-[0.18em] text-silver">{t.liveCount}</p>
          <p className="mt-2 text-4xl font-bold tabular-nums">{load ? people : "—"}</p>
          <p className="mt-1 text-sm text-silver">{t.totalPeople}</p>
        </article>
      </section>

      {load?.mode === "demo" ? (
        <p className="rounded-2xl border border-line bg-card p-4 text-sm leading-relaxed text-silver">
          {load.reason === "empty" ? t.demoEmpty : t.demoOffline}
        </p>
      ) : null}

      {!load ? <p className="text-silver">{t.loading}</p> : null}

      {featured && featuredVisible ? (
        <section className="card-rim rounded-2xl border border-line bg-card p-4 sm:p-6">
          <p className="text-xs uppercase tracking-[0.2em] text-silver">{t.featured}</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-fg sm:text-6xl">{featured.title}</h1>
          {featured.preview ? (
            <p className="mt-4 max-w-3xl text-base font-semibold leading-relaxed text-[#38BDF8]">
              {featured.preview}
            </p>
          ) : null}
          <p className="mt-3 text-sm text-fg">{formatWhen(featured.starts_at, locale)}</p>
          <div className="mt-5">
            {featuredPhase === "before" ? (
              <>
                <Countdown startsAt={featured.starts_at} now={now} labels={t} />
                <p
                  className={`mt-3 text-xs leading-relaxed transition-opacity sm:text-sm ${
                    now !== null && new Date(featured.starts_at).getTime() - now <= 60000 && new Date(featured.starts_at).getTime() - now > 0
                      ? "animate-pulse text-[#6366F1]"
                      : "text-[#6366F1]"
                  }`}
                >
                  <span className="mr-1 font-bold text-fg dark:text-white">
                    {locale === "ru" ? "Внимание:" : "Attention:"}
                  </span>
                  <span style={{ color: "#6366F1" }}>
                    {locale === "en"
                      ? " once the countdown ends, a 15-second window will open—get ready in advance to tap the button and seal your presence."
                      : " по окончании обратного отсчёта откроется окно с 15-секундным интервалом — приготовьтесь заранее нажать на кнопку, чтобы зафиксировать своё присутствие."}
                  </span>
                </p>
              </>
            ) : (
              <p className="rounded-xl border border-line px-4 py-6 text-center text-2xl font-bold">
                {featuredPhase === "live" ? t.liveNow : t.windowClosed}
              </p>
            )}
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-silver">
              <span className="mr-2 text-3xl font-bold tabular-nums text-fg">
                {featuredPhase === "before" ? featured.intent_count : featured.participation_count}
              </span>
              {featuredPhase === "before" ? t.ready : t.hereNow}
            </p>
            <Link href={`/event/${featured.id}`} className={`${buttonPrimary} w-full sm:w-auto`}>
              {t.openEvent}
            </Link>
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        {statusFilter !== "past" ? (
          <h2 className="font-display text-3xl">{t.upcoming}</h2>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-12">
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
            {t.sort}
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value === "people" ? "people" : "time")}
              className="mt-2 min-h-12 w-full rounded-xl border border-line bg-card px-3 text-base text-fg"
            >
              <option value="time">{t.sortTime}</option>
              <option value="people">{t.sortPeople}</option>
            </select>
          </label>
        </div>

        {statusFilter !== "past" ? (
          <>
            {load && rest.length === 0 ? (
              <p className="text-silver">{needle || langFilter !== "all" ? t.noMatch : t.emptyUpcoming}</p>
            ) : null}
            {rest.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((event) => (
                  <EventCard key={event.id} event={event} now={now} />
                ))}
              </div>
            ) : null}
          </>
        ) : null}
      </section>

      {load && past.length > 0 ? (
        <section className="mt-2 border-t border-line/60 pt-6">
          <button
            type="button"
            onClick={() => setArchiveOpen((prev) => !prev)}
            className="card-rim flex w-full items-center justify-between rounded-2xl border border-line bg-card px-5 py-4 text-left transition-colors hover:border-[#6366F1]/60"
          >
            <div className="flex items-center gap-3">
              <h2 className="font-display text-xl text-fg sm:text-2xl">
                {locale === "en" ? "Past events archive" : "Архив прошедших событий"}
              </h2>
              <span className="rounded-md border border-line px-2.5 py-0.5 font-mono text-xs text-silver">
                {past.length}
              </span>
            </div>
            <span className="text-sm font-medium text-[#6366F1]">
              {isArchiveExpanded
                ? locale === "en"
                  ? "Hide ▲"
                  : "Свернуть ▲"
                : locale === "en"
                  ? "Show ▼"
                  : "Развернуть ▼"}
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
