"use client";

import { toPng } from "html-to-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Countdown } from "@/components/countdown";
import { peopleLine, useI18n } from "@/components/providers";
import { downloadQr, QrPanel } from "@/components/qr-panel";
import { StoryCard } from "@/components/story-card";
import { SunLoader } from "@/components/sun-loader";
import { useNow } from "@/components/use-now";
import { finalizeEvent, getEvent, mapRow, registerIntent, registerPresence, sendReport } from "@/lib/data";
import { hasFlag } from "@/lib/device";
import { copyText, eventUrl, formatWhen } from "@/lib/format";
import { downloadIcs } from "@/lib/ics";
import { soundManager } from "@/lib/sound";
import { getSupabase } from "@/lib/supabase";
import { phaseOf, windowSecondsLeft } from "@/lib/time";
import type { EventRow, ReportReason, SquareEvent } from "@/lib/types";
import { buttonGhost, buttonPrimary, fieldClass } from "@/lib/ui";

const reasons: ReportReason[] = ["spam", "violence", "fraud", "other"];

function buildGoogleCalendarUrl(event: SquareEvent, url: string, locale: string) {
  const start = new Date(event.starts_at);
  const end = new Date(start.getTime() + 15 * 60 * 1000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const details =
    locale === "en"
      ? `15-second sync window opens at the exact second. Join here: ${url}\n\n${event.description || ""}`
      : `15-секундное окно синхронного присутствия откроется ровно в указанную секунду. Вход в комнату: ${url}\n\n${event.description || ""}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${event.title} — INOTALONE`,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: details.trim(),
    location: url,
  });
  return `https://google.com{params.toString()}`;
}

export function EventScreen({ id }: { id: string }) {
  const { t, locale } = useI18n();
  const now = useNow();
  const router = useRouter();
  const search = useSearchParams();
  const [event, setEvent] = useState<SquareEvent | null>(null);
  const [missing, setMissing] = useState(false);
  const [joined, setJoined] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [hash, setHash] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdOpen, setCreatedOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const [mounted, setMounted] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const eventRef = useRef<SquareEvent | null>(null);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setCreatedOpen(search.get("created") === "1");
    if (search.get("local") === "1") setNotice(t.savedLocally);
  }, [search, t.savedLocally]);

  useEffect(() => {
    let stop = false;
    setEvent(null);
    setMissing(false);
    setHash(null);
    setJoined(hasFlag("intent", id));
    setPressed(hasFlag("presence", id));

    const pull = async () => {
      const result = await getEvent(id);
      if (stop) return;
      if (!result.event) {
        setMissing(true);
        setEvent(null);
        return;
      }
      setMissing(false);
      setEvent(result.event);
      if (result.event.result_hash) setHash(result.event.result_hash);
    };

    void pull();
    const supabase = getSupabase();
    const channel = supabase
      ?.channel(`event-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "events", filter: `id=eq.${id}` },
        (payload) => {
          const row = payload.new as Partial<EventRow>;
          if (!row?.id) return;
          setEvent((current) => {
            const base = current ?? (row as EventRow);
            return mapRow({ ...base, ...row } as EventRow, "remote");
          });
        },
      )
      .subscribe();
    const poll = window.setInterval(() => void pull(), 4000);
    return () => {
      stop = true;
      window.clearInterval(poll);
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [id]);

  useEffect(() => {
    if (event) document.title = `${event.title} — INOTALONE`;
  }, [event]);

  eventRef.current = event;
  const phase = event && now !== null ? phaseOf(event.starts_at, now) : null;
  const after = phase === "after";

  useEffect(() => {
    if (!after) return;
    let stop = false;
    const timer = window.setTimeout(() => {
      if (stop) return;
      const latest = eventRef.current;
      if (!latest) return;
      if (latest.result_hash) {
        setHash(latest.result_hash);
        return;
      }
      finalizeEvent(latest)
        .then((result) => {
          if (stop) return;
          setHash(result.hash);
          setEvent(result.event);
        })
        .catch(() => {});
    }, 1500);
    return () => {
      stop = true;
      window.clearTimeout(timer);
    };
  }, [after, event?.id]);
  const url = event ? eventUrl(event.id) : "";
  const showResult = Boolean(event && (pressed || after));
  const secondsLeft = event && now !== null ? windowSecondsLeft(event.starts_at, now) : 15;

  async function onIntent() {
    if (!event || joined) return;
    setBusy("intent");
    setError(null);
    try {
      setEvent(await registerIntent(event));
      setJoined(true);
    } catch {
      setError(t.intentFail);
    } finally {
      setBusy(null);
    }
  }

  async function onPresence() {
    if (!event || pressed || phase !== "live" || now === null) return;
    setBusy("presence");
    setError(null);
    soundManager.playChord();
    try {
      const updated = await registerPresence(event);
      setEvent(updated);
    } catch {
      setEvent({
        ...event,
        participation_count: event.participation_count + 1,
      });
    } finally {
      setPressed(true);
      setBusy(null);
    }
  }

  async function onCopy(value: string) {
    const ok = await copyText(value);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  }

  async function onCard() {
    if (!cardRef.current || !event) return;
    setBusy("card");
    setError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        width: 1080,
        height: 1920,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: "#0A0A0A",
        style: { transform: "none", margin: "0" },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `inotalone-${event.id}-9-16.png`;
      link.click();
    } catch {
      setError(t.cardFail);
    } finally {
      setBusy(null);
    }
  }

  async function onShareCard() {
    if (!cardRef.current || !event) return;
    setBusy("share");
    setError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        width: 1080,
        height: 1920,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: "#0A0A0A",
        style: { transform: "none", margin: "0" },
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `inotalone-${event.id}.png`, { type: "image/png" });

      if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: event.title,
          text: `${event.title} — INOTALONE`,
        });
      } else {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `inotalone-${event.id}-9-16.png`;
        link.click();
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setError(t.cardFail);
      }
    } finally {
      setBusy(null);
    }
  }

  async function onReport(formEvent: React.FormEvent) {
    formEvent.preventDefault();
    if (!event) return;
    setBusy("report");
    setError(null);
    try {
      await sendReport(event, reason, details);
      setDetails("");
      setReportSubmitted(true);
    } catch {
      setError(t.reportFail);
    } finally {
      setBusy(null);
    }
  }

  function closeReportModal() {
    setReportOpen(false);
    setReportSubmitted(false);
    setError(null);
  }
  if (missing) {
    return (
      <div className="border border-line bg-card p-6">
        <p>{t.missing}</p>
        <Link href="/" className={`${buttonPrimary} mt-4`}>
          {t.backHome}
        </Link>
      </div>
    );
  }

  if (!event) return <SunLoader locale={locale} />;

  const phrase = peopleLine(locale, event.participation_count, event.title);
  const othersCount = Math.max(0, event.intent_count - 1);
  const reasonLabel = {
    spam: t.reasonSpam,
    violence: t.reasonViolence,
    fraud: t.reasonFraud,
    other: t.reasonOther,
  };

  return (
    <article className="flex flex-col gap-6">
      {notice ? <p className="border border-line bg-card p-4 text-sm leading-relaxed">{notice}</p> : null}

      <section className="card-rim rounded-2xl border border-line bg-card p-4 sm:p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-silver">
          {event.language === "ru" ? t.langRu : event.language === "en" ? t.langEn : t.langGlobal}
          {event.source === "local" ? ` · ${t.localBadge}` : ""}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-6xl">{event.title}</h1>

        <div className="mt-6">
          {phase === null && !pressed ? (
            <div className="flex items-center justify-center py-8 text-silver">
              <span className="text-sm">{locale === "en" ? "Syncing clock..." : "Синхронизация времени..."}</span>
            </div>
          ) : null}

          {phase === "before" ? (
            <>
              <Countdown startsAt={event.starts_at} now={now} labels={t} />
              <p
                className={`mt-3 text-xs leading-relaxed transition-opacity sm:text-sm ${
                  now !== null && new Date(event.starts_at).getTime() - now <= 60000 && new Date(event.starts_at).getTime() - now > 0
                    ? "animate-pulse"
                    : ""
                }`}
              >
                <span className="mr-1 font-bold text-fg">
                  {locale === "ru" ? "Внимание:" : "Attention:"}
                </span>
                <span className="text-[#6366F1]">
                  {locale === "en"
                    ? "once the countdown ends, a 15-second window will open—get ready in advance to tap the button and seal your presence."
                    : "по окончании обратного отсчёта откроется окно с 15-секундным интервалом — приготовьтесь заранее нажать на кнопку, чтобы зафиксировать своё присутствие."}
                </span>
              </p>

              <div className="mt-5 border-t border-line/50 pt-4">
                {!joined ? (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => void onIntent()}
                      disabled={busy === "intent"}
                      className={`${buttonPrimary} w-full sm:w-auto`}
                    >
                      {busy === "intent" ? "..." : locale === "en" ? "I'm in" : "Я в деле"}
                    </button>
                    {!event.hide_count_before ? (
                      <div className="text-sm text-silver">
                        {locale === "en" ? "Ready to join:" : "Уже в деле:"}{" "}
                        <span className="font-bold tabular-nums text-fg">{event.intent_count}</span>
                      </div>
                    ) : (
                      <div className="text-xs uppercase tracking-[0.14em] text-silver">{t.signalBuilding}</div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-xl border border-[#6366F1]/40 bg-[#6366F1]/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm leading-snug text-fg">
                      <span className="font-bold text-[#6366F1]">
                        {event.hide_count_before
                          ? locale === "en"
                            ? "You're in ✓"
                            : "Вы в деле ✓"
                          : locale === "en"
                            ? `You and ${othersCount} more are in!`
                            : `Вы и ещё ${othersCount} в деле!`}
                      </span>{" "}
                      <span className="text-silver">
                        {locale === "en"
                          ? "Share the link with friends so even more join."
                          : "Поделитесь ссылкой с друзьями."}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => void onCopy(url)}
                      className={`${buttonPrimary} shrink-0 px-4 py-2 text-xs`}
                    >
                      {copied ? t.copied : t.copyLink}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : null}
          {phase === "live" && !pressed ? (
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0B0D14] p-6 sm:static sm:mx-auto sm:aspect-square sm:w-full sm:max-w-[440px] sm:rounded-3xl sm:border sm:border-[#6366F1]/40 sm:shadow-[0_0_60px_rgba(99,102,241,0.35)]">
              <div className="relative flex flex-1 items-center justify-center">
                <span className="pointer-events-none absolute h-64 w-64 animate-ping rounded-full bg-[#6366F1]/20 duration-1000" />
                <span className="pointer-events-none absolute h-56 w-56 animate-pulse rounded-full border border-[#818CF8]/40" />
                <button
                  type="button"
                  onClick={() => void onPresence()}
                  disabled={busy === "presence"}
                  className="group relative z-10 flex h-48 w-48 cursor-pointer select-none flex-col items-center justify-center rounded-full border-4 border-[#818CF8] bg-[#6366F1] text-white shadow-[0_0_50px_rgba(99,102,241,0.8)] transition-all duration-150 hover:bg-[#4F46E5] active:scale-95 sm:h-52 sm:w-52"
                >
                  <span className="text-2xl font-black uppercase tracking-wider transition-transform group-hover:scale-105 sm:text-3xl">
                    {t.iAmHere}
                  </span>
                  <span className="mt-2 font-mono text-sm font-semibold tabular-nums tracking-widest text-white/85">
                    00:{String(Math.max(0, secondsLeft)).padStart(2, "0")}
                  </span>
                </button>
              </div>
              <p className="mt-4 text-center text-[11px] uppercase tracking-[0.2em] text-silver/80">
                {locale === "ru" ? "15-секундное окно фиксации консенсуса" : "15-second consensus window active"}
              </p>
            </div>
          ) : null}

          {phase === "live" && pressed ? (
            <p className="mb-4 text-center text-sm uppercase tracking-[0.18em] text-silver">
              {t.hereNow}: {event.participation_count} · {secondsLeft}
            </p>
          ) : null}

          {showResult ? (
            <div className="mt-2 flex flex-col gap-4">
              {after && !pressed ? <p className="text-sm text-silver">{t.windowClosed}</p> : null}
              <h2 className="font-display text-4xl leading-tight sm:text-5xl">{phrase}</h2>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-silver">{t.hashLabel}</p>
                {hash ? (
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <p className="flex-1 break-all border border-line p-3 text-sm">{hash}</p>
                    <button type="button" className={buttonGhost} onClick={() => void onCopy(hash)}>
                      {copied ? t.copied : t.copyHash}
                    </button>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-silver">{t.hashWait}</p>
                )}
              </div>
              <div className="w-full">
                <p className="mb-3 text-sm text-silver">
                  {locale === "en"
                    ? "Your participation card (1080×1920) — save and share on social media to mark your presence"
                    : "Карточка вашего участия (1080×1920) — сохраните и разместите в соцсетях, если хотите поделиться своим присутствием"}
                </p>
                <div className="flex w-full justify-center">
                  <div className="relative h-[426px] w-[240px] shrink-0 overflow-hidden rounded-xl border border-line shadow-lg">
                    <div className="origin-top-left scale-[0.2222]">
                      <StoryCard
                        ref={cardRef}
                        slogan={t.slogan}
                        kicker={t.square}
                        title={event.title}
                        when={formatWhen(event.starts_at, locale)}
                        count={event.participation_count}
                        phrase={phrase}
                        hash={hash ?? ""}
                        url={url}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => void onShareCard()}
                  disabled={!hash || busy === "share" || busy === "card"}
                  className={`${buttonPrimary} w-full sm:w-auto`}
                >
                  {busy === "share"
                    ? "..."
                    : locale === "en"
                      ? "Share card"
                      : "Поделиться карточкой"}
                </button>
                <button
                  type="button"
                  onClick={() => void onCard()}
                  disabled={!hash || busy === "card" || busy === "share"}
                  className={`${buttonGhost} w-full sm:w-auto`}
                >
                  {busy === "card" ? t.downloading : t.downloadCard}
                </button>
                <Link href="/create" className={`${buttonGhost} w-full sm:w-auto`}>
                  {t.createYours}
                </Link>
                <Link href="/about#support" className={`${buttonGhost} w-full sm:w-auto`}>
                  {t.support}
                </Link>
              </div>
            </div>
          ) : null}

          {error ? <p className="mt-4 border border-line p-3 text-sm">{error}</p> : null}
        </div>

        {(event.preview || event.description) ? (
          <div className="mt-6 border-t border-line/50 pt-5">
            {event.preview ? (
              <p className="max-w-3xl text-base font-semibold leading-relaxed text-[#38BDF8]">
                {event.preview}
              </p>
            ) : null}
            {event.description ? (
              <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-silver">
                {event.description}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mt-4 border-t border-line/50 pt-3 text-sm text-silver">
          {t.when}: <span className="font-medium text-fg">{formatWhen(event.starts_at, locale)}</span>
        </p>
      </section>

      <section ref={shareRef} className="border border-line bg-card p-4 sm:p-6">
        <h2 className="text-xs uppercase tracking-[0.18em] text-silver">{t.share}</h2>
        <p className="mt-3 break-all text-sm">{url}</p>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-stretch">
          <QrPanel value={url} />
          <div className="flex flex-col justify-between gap-2 sm:w-64">
            <button
              type="button"
              style={{ minHeight: 0 }}
              className={`${buttonGhost} flex-1 py-1.5 text-xs sm:text-sm`}
              onClick={() => void onCopy(url)}
            >
              {copied ? t.copied : t.copyLink}
            </button>
            <button
              type="button"
              style={{ minHeight: 0 }}
              className={`${buttonGhost} flex-1 py-1.5 text-xs sm:text-sm`}
              onClick={() => downloadQr(shareRef.current, `inotalone-${event.id}-qr.png`)}
            >
              {t.downloadQr}
            </button>
            {phase !== "after" ? (
              <>
                <a
                  href={buildGoogleCalendarUrl(event, url, locale)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ minHeight: 0 }}
                  className={`${buttonGhost} flex-1 py-1.5 text-xs sm:text-sm`}
                >
                  {locale === "en" ? "Remind in Google Calendar" : "Напомнить в Google Календарь"}
                </a>
                <button
                  type="button"
                  style={{ minHeight: 0 }}
                  className={`${buttonGhost} flex-1 py-1.5 text-xs sm:text-sm`}
                  onClick={() => downloadIcs({ id: event.id, title: event.title, description: event.description, startsAt: event.starts_at, url })}
                >
                  {t.addCalendar}
                </button>
              </>
            ) : null}
          </div>
        </div>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-silver sm:text-sm">
          {locale === "en"
            ? "Share this link so more people learn about the event."
            : "Поделитесь этой ссылкой, чтобы о событии узнало больше людей."}
        </p>
      </section>
      <div>
        <button
          type="button"
          className={buttonGhost}
          onClick={() => {
            setReportSubmitted(false);
            setReportOpen(true);
          }}
        >
          {t.report}
        </button>
      </div>

      {mounted && createdOpen
        ? createPortal(
            <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-6">
              <div
                ref={modalRef}
                className="relative m-auto w-full max-w-[360px] rounded-2xl border border-line bg-card p-5 shadow-2xl sm:max-w-md"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCreatedOpen(false);
                    router.replace(`/event/${event.id}`);
                  }}
                  className="hover:border-accent absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-lg text-silver transition-colors hover:text-fg"
                  aria-label={t.close}
                >
                  ×
                </button>
                <h2 className="pr-10 font-display text-2xl sm:text-3xl">{t.createdTitle}</h2>
                {search.get("local") === "1" ? <p className="mt-2.5 text-xs leading-relaxed text-silver sm:text-sm">{t.savedLocally}</p> : null}
                <p className="mt-2.5 break-all text-xs text-silver sm:text-sm">{url}</p>
                <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:items-stretch">
                  <div className="h-44 w-44 shrink-0 sm:h-auto sm:w-auto">
                    <QrPanel value={url} />
                  </div>
                  <div className="flex w-full min-w-0 flex-col justify-center gap-2">
                    <button type="button" className={`${buttonPrimary} w-full`} onClick={() => void onCopy(url)}>
                      {copied ? t.copied : t.copyLink}
                    </button>
                    <button type="button" className={`${buttonGhost} w-full`} onClick={() => downloadQr(modalRef.current, `inotalone-${event.id}-qr.png`)}>
                      {t.downloadQr}
                    </button>
                  </div>
                </div>
                <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-silver sm:text-sm">
                  {locale === "en"
                    ? "Share this link so more people learn about the event."
                    : "Поделитесь этой ссылкой, чтобы о событии узнало больше людей."}
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    className={`${buttonGhost} w-full`}
                    onClick={() => {
                      setCreatedOpen(false);
                      router.replace(`/event/${event.id}`);
                    }}
                  >
                    {t.close}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {mounted && reportOpen
        ? createPortal(
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-6"
              onClick={closeReportModal}
            >
              {reportSubmitted ? (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative m-auto w-full max-w-[360px] rounded-2xl border border-line bg-card p-6 text-center shadow-2xl sm:max-w-md"
                >
                  <button
                    type="button"
                    onClick={closeReportModal}
                    className="hover:border-accent absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-lg text-silver transition-colors hover:text-fg"
                    aria-label={t.close}
                  >
                    ×
                  </button>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 text-xl font-bold text-[#38BDF8]">
                    ✓
                  </div>
                  <h2 className="mt-4 font-display text-2xl sm:text-3xl">
                    {locale === "en" ? "Report received" : "Обращение принято"}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-silver">
                    {locale === "en"
                      ? "Thank you for helping keep INOTALONE safe. We strive to maintain a clean space—moderators will review this event shortly."
                      : "Спасибо за участие в жизни проекта. Мы стремимся сделать INOTALONE безопасным пространством — модераторы проверят это событие в ближайшее время."}
                  </p>
                  <button type="button" onClick={closeReportModal} className={`${buttonPrimary} mt-5 w-full`}>
                    {t.close}
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={onReport}
                  onClick={(e) => e.stopPropagation()}
                  className="relative m-auto w-full max-w-[360px] rounded-2xl border border-line bg-card p-5 shadow-2xl sm:max-w-md"
                >
                  <button
                    type="button"
                    onClick={closeReportModal}
                    className="hover:border-accent absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-bg text-lg text-silver transition-colors hover:text-fg"
                    aria-label={t.close}
                  >
                    ×
                  </button>
                  <h2 className="pr-10 font-display text-3xl">{t.reportTitle}</h2>
                  <label className="mt-4 block text-sm text-silver">
                    {t.reportReason}
                    <select value={reason} onChange={(item) => setReason(item.target.value as ReportReason)} className={`${fieldClass} mt-2`}>
                      {reasons.map((item) => (
                        <option key={item} value={item}>
                          {reasonLabel[item]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="mt-4 block text-sm text-silver">
                    {t.reportDetails}
                    <textarea
                      value={details}
                      onChange={(item) => setDetails(item.target.value)}
                      rows={3}
                      maxLength={500}
                      className={`${fieldClass} mt-2 min-h-24`}
                    />
                  </label>
                  {error ? <p className="mt-3 text-xs text-red-400">{error}</p> : null}
                  <div className="mt-5 flex gap-3">
                    <button type="button" onClick={closeReportModal} className={`${buttonGhost} flex-1`}>
                      {t.close}
                    </button>
                    <button type="submit" disabled={busy === "report"} className={`${buttonPrimary} flex-1`}>
                      {busy === "report" ? "..." : t.reportSend}
                    </button>
                  </div>
                </form>
              )}
            </div>,
            document.body,
          )
        : null}
    </article>
  );
}
