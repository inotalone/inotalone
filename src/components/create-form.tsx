"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers";
import { createEvent } from "@/lib/data";
import { combineLocalSlot, dateInputValue, nextFiveMinuteSlot } from "@/lib/time";
import type { EventLanguage } from "@/lib/types";
import { buttonPrimary, fieldClass } from "@/lib/ui";

const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const minutes = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

export function CreateForm() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState<EventLanguage>("ru");
  const [languageTouched, setLanguageTouched] = useState(false);
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("12");
  const [minute, setMinute] = useState("00");
  const [minDate, setMinDate] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [isUnlisted, setIsUnlisted] = useState(false);
  const [hideCountBefore, setHideCountBefore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    document.title = `${t.create} — INOTALONE`;
  }, [t.create]);

  useEffect(() => {
    const slot = nextFiveMinuteSlot();
    setDate(dateInputValue(slot));
    setHour(String(slot.getHours()).padStart(2, "0"));
    setMinute(String(slot.getMinutes()).padStart(2, "0"));
    setMinDate(dateInputValue(new Date()));
  }, []);

  useEffect(() => {
    if (!languageTouched) setLanguage(locale === "en" ? "en" : "ru");
  }, [locale, languageTouched]);

  const ready = title.trim() && preview.trim() && description.trim() && agreed && !pending;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const startsAt = combineLocalSlot(date, hour, minute);
    if (new Date(startsAt).getTime() <= Date.now()) {
      setError(t.needFuture);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const created = await createEvent({
        title: title.trim(),
        preview: preview.trim(),
        description: description.trim(),
        language,
        starts_at: startsAt,
        is_unlisted: isUnlisted,
        hide_count_before: hideCountBefore,
      });
      const notice = created.mode === "demo" ? "&local=1" : "";
      router.push(`/event/${created.event.id}?created=1${notice}`);
    } catch {
      setError(t.createFail);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl flex-col gap-5">
      <div>
        <h1 className="font-display text-4xl sm:text-5xl">{t.createTitle}</h1>
        <p className="mt-3 text-sm leading-relaxed text-silver">{t.createLead}</p>
      </div>

      <label className="text-sm text-silver">
        {t.fieldTitle}
        <input
          required
          maxLength={100}
          value={title}
          onChange={(event) => setTitle(event.target.value.slice(0, 100))}
          placeholder={t.titlePlaceholder}
          className={`${fieldClass} mt-2`}
        />
        <span className="mt-1 block text-right tabular-nums">{title.length}/100</span>
      </label>

      <label className="text-sm text-silver">
        {t.fieldPreview}
        <textarea
          required
          maxLength={250}
          value={preview}
          onChange={(event) => setPreview(event.target.value.slice(0, 250))}
          placeholder={t.previewPlaceholder}
          className={`${fieldClass} mt-2 min-h-24 py-3`}
        />
        <span className="mt-1 block text-right tabular-nums">{preview.length}/250</span>
      </label>

      <label className="text-sm text-silver">
        {t.fieldDescription}
        <textarea
          required
          maxLength={3000}
          value={description}
          onChange={(event) => setDescription(event.target.value.slice(0, 3000))}
          placeholder={t.descriptionPlaceholder}
          className={`${fieldClass} mt-2 min-h-48 py-3`}
        />
        <span className="mt-1 block text-right tabular-nums">{description.length}/3000</span>
      </label>

      <label className="text-sm text-silver">
        {t.fieldLanguage}
        <select
          value={language}
          onChange={(event) => {
            setLanguageTouched(true);
            setLanguage(event.target.value as EventLanguage);
          }}
          className={`${fieldClass} mt-2`}
        >
          <option value="ru">{t.langRu}</option>
          <option value="en">{t.langEn}</option>
          <option value="global">{t.langGlobal}</option>
        </select>
      </label>

      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 text-sm text-silver">{t.timeHint}</legend>
        <label className="text-sm text-silver">
          {t.fieldDate}
          <input
            type="date"
            required
            value={date}
            min={minDate || undefined}
            onChange={(event) => setDate(event.target.value)}
            className={`${fieldClass} mt-2`}
          />
        </label>
        <label className="text-sm text-silver">
          {t.fieldHour}
          <select value={hour} onChange={(event) => setHour(event.target.value)} className={`${fieldClass} mt-2`}>
            {hours.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-silver">
          {t.fieldMinute}
          <select value={minute} onChange={(event) => setMinute(event.target.value)} className={`${fieldClass} mt-2`}>
            {minutes.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-5">
        <legend className="text-sm font-semibold text-fg mb-1">{t.privacyAndDisplay}</legend>
        <label className="flex items-center gap-3 text-sm text-silver cursor-pointer">
          <input
            type="checkbox"
            checked={isUnlisted}
            onChange={(e) => setIsUnlisted(e.target.checked)}
            className="h-4 w-4 rounded accent-indigo-600"
          />
          <span>{t.unlistedLabel}</span>
        </label>
        <label className="flex items-center gap-3 text-sm text-silver cursor-pointer">
          <input
            type="checkbox"
            checked={hideCountBefore}
            onChange={(e) => setHideCountBefore(e.target.checked)}
            className="h-4 w-4 rounded accent-indigo-600"
          />
          <span>{t.hideCountLabel}</span>
        </label>
      </fieldset>
      <label className="flex items-start gap-3 text-sm leading-relaxed">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
          className="mt-1 h-5 w-5 accent-indigo-600 rounded"
        />
        <span className="text-silver">
          {t.agree}{" "}
          <Link href="/terms" className="underline decoration-silver underline-offset-4 text-fg hover:text-indigo-400">
            {t.rules}
          </Link>
        </span>
      </label>

      {error ? <p className="border border-line bg-card p-3 text-sm">{error}</p> : null}

      <button type="submit" disabled={!ready} className={`${buttonPrimary} w-full sm:w-auto`}>
        {pending ? t.submitting : `+ ${t.submit}`}
      </button>
    </form>
  );
}
