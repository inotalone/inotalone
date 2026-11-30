"use client";

import { toPng } from "html-to-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/countdown";
import { peopleLine, useI18n } from "@/components/providers";
import { downloadQr, QrPanel } from "@/components/qr-panel";
import { StoryCard } from "@/components/story-card";
import { useNow } from "@/components/use-now";
import { finalizeEvent, getEvent, mapRow, registerIntent, registerPresence, sendReport } from "@/lib/data";
import { hasFlag } from "@/lib/device";
import { copyText, eventUrl, formatWhen } from "@/lib/format";
import { downloadIcs } from "@/lib/ics";
import { getSupabase } from "@/lib/supabase";
import { phaseOf, windowSecondsLeft } from "@/lib/time";
import type { EventRow, ReportReason, SquareEvent } from "@/lib/types";
import { buttonGhost, buttonPrimary, fieldClass } from "@/lib/ui";

const reasons: ReportReason[] = ["spam", "violence", "fraud", "other"];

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
  const [reason, setReason] = useState<ReportReason>("spam");
  const [details, setDetails] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const eventRef = useRef<SquareEvent | null>(null);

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
    try {
      setEvent(await registerPresence(event));
      setPressed(true);
    } catch {
      setError(t.presenceFail);
    } finally {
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
        height: 1080,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: "#0A0A0A",
        style: { transform: "none", margin: "0" },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `inotalone-${event.id}.png`;
      link.click();
    } catch {
      setError(t.cardFail);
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
      const result = await sendReport(event, reason, details);
      setNotice(result === "local" ? t.reportLocal : t.reportSent);
      setReportOpen(false);
    } catch {
      setError(t.reportFail);
    } finally {
      setBusy(null);
    }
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

  if (!event) return <p className="text-silver">{t.loading}</p>;

  const phrase = peopleLine(locale, event.participation_count, event.title);
  const reasonLabel = {
    spam: t.reasonSpam,
    violence: t.reasonViolence,
    fraud: t.reasonFraud,
    other: t.reasonOther,
  };

  return (
    <article className="flex flex-col gap-6">
      {notice ? <p className="border border-line bg-card p-4 text-sm leading-relaxed">{notice}</p> : null}

      <header className="border border-line bg-card p-4 sm:p-6">
        <p className="text-xs uppercase tracking-[0.18em] text-silver">
          {event.language === "ru" ? t.langRu : event.language === "en" ? t.langEn : t.langGlobal}
          {event.source === "local" ? ` · ${t.localBadge}` : ""}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-6xl">{event.title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-silver">{event.preview}</p>
        <p className="mt-3 text-sm">
          {t.when}: {formatWhen(event.starts_at, locale)}
        </p>
      </header>

      <section className="border border-line bg-card p-4 sm:p-6">
        {phase === null && !pressed ? <p className="text-silver">{t.loading}</p> : null}
        {phase === "before" ? <Countdown startsAt={event.starts_at} now={now} labels={t} /> : null}
        {phase === "live" && !pressed ? (
          <div className="flex flex-col items-stretch gap-4">
            <p className="text-center text-sm uppercase tracking-[0.18em] text-silver">{t.hereNow}</p>
            <p className="text-center text-5xl font-bold tabular-nums">{event.participation_count}</p>
            <button type="button" onClick={() => void onPresence()} disabled={busy === "presence"} className={`${buttonPrimary} pulse-here min-h-20 text-2xl`}>
              {t.iAmHere} · {secondsLeft}
            </button>
          </div>
        ) : null}
        {phase === "before" ? (
          <div className="mt-5 flex flex-col gap-3">
            <p className="text-sm text-silver">
              <span className="mr-2 text-3xl font-bold tabular-nums text-fg">{event.intent_count}</span>
              {t.ready}
            </p>
            {joined ? <p>{t.youAreIn}</p> : null}
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={() => void onIntent()} disabled={joined || busy === "intent"} className={`${buttonPrimary} w-full sm:w-auto`}>
                {busy === "intent" ? t.counting : t.countMeIn}
              </button>
              <button
                type="button"
                className={`${buttonGhost} w-full sm:w-auto`}
                onClick={() => downloadIcs({ id: event.id, title: event.title, description: event.description, startsAt: event.starts_at, url })}
              >
                {t.addCalendar}
              </button>
            </div>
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
              <p className="text-xs uppercase tracking-[0.16em] text-silver">{t.hashLabel}</p>
              {hash ? (
                <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <p className="flex-1 break-all border border-line p-3 text-sm">{hash}</p>
                  <button type="button" className={buttonGhost} onClick={() => void onCopy(hash)}>
                    {copied ? t.copied : t.copyHash}
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-sm text-silver">{t.hashWait}</p>
              )}
            </div>
            <div>
              <p className="mb-3 text-sm text-silver">{t.cardPreview}</p>
              <div className="h-[280px] w-[280px] overflow-hidden border border-line">
                <div className="origin-top-left scale-[0.25925]">
                  <StoryCard
                    ref={cardRef}
                    logo={t.logo}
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
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={() => void onCard()} disabled={!hash || busy === "card"} className={`${buttonPrimary} w-full sm:w-auto`}>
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
      </section>

      <section className="border border-line bg-card p-4 sm:p-6">
        <h2 className="text-xs uppercase tracking-[0.18em] text-silver">{t.description}</h2>
        <p className="mt-3 whitespace-pre-wrap leading-relaxed">{event.description}</p>
      </section>

      <section ref={shareRef} className="border border-line bg-card p-4 sm:p-6">
        <h2 className="text-xs uppercase tracking-[0.18em] text-silver">{t.share}</h2>
        <p className="mt-3 break-all text-sm">{url}</p>
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end">
          <QrPanel value={url} />
          <div className="flex flex-col gap-3">
            <button type="button" className={buttonGhost} onClick={() => void onCopy(url)}>
              {copied ? t.copied : t.copyLink}
            </button>
            <button type="button" className={buttonGhost} onClick={() => downloadQr(shareRef.current, `inotalone-${event.id}-qr.png`)}>
              {t.downloadQr}
            </button>
            {phase !== "after" ? (
              <button
                type="button"
                className={buttonGhost}
                onClick={() => downloadIcs({ id: event.id, title: event.title, description: event.description, startsAt: event.starts_at, url })}
              >
                {t.addCalendar}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <div>
        <button type="button" className={buttonGhost} onClick={() => setReportOpen(true)}>
          {t.report}
        </button>
      </div>

      {createdOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <div ref={modalRef} className="w-full max-w-md border border-line bg-card p-5">
            <h2 className="font-display text-3xl">{t.createdTitle}</h2>
            {search.get("local") === "1" ? <p className="mt-3 text-sm leading-relaxed text-silver">{t.savedLocally}</p> : null}
            <p className="mt-3 break-all text-sm">{url}</p>
            <div className="mt-4">
              <QrPanel value={url} />
            </div>
            <div className="mt-4 flex flex-col gap-3">
              <button type="button" className={buttonPrimary} onClick={() => void onCopy(url)}>
                {copied ? t.copied : t.copyLink}
              </button>
              <button type="button" className={buttonGhost} onClick={() => downloadQr(modalRef.current, `inotalone-${event.id}-qr.png`)}>
                {t.downloadQr}
              </button>
              <button
                type="button"
                className={buttonGhost}
                onClick={() => {
                  setCreatedOpen(false);
                  router.replace(`/event/${event.id}`);
                }}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {reportOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <form onSubmit={onReport} className="w-full max-w-md border border-line bg-card p-5">
            <h2 className="font-display text-3xl">{t.reportTitle}</h2>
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
                maxLength={500}
                value={details}
                onChange={(item) => setDetails(item.target.value.slice(0, 500))}
                className={`${fieldClass} mt-2 min-h-28 py-3`}
              />
            </label>
            <div className="mt-4 flex flex-col gap-3">
              <button type="submit" disabled={busy === "report"} className={buttonPrimary}>
                {busy === "report" ? t.reportSending : t.reportSend}
              </button>
              <button type="button" className={buttonGhost} onClick={() => setReportOpen(false)}>
                {t.close}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </article>
  );
}
