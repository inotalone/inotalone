"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers";
import { createEvent } from "@/lib/data";
import { dateInputValue, nextFiveMinuteSlot } from "@/lib/time";
import type { EventLanguage } from "@/lib/types";
import { buttonPrimary, fieldClass } from "@/lib/ui";

const hours = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));
const minutes = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

const TIMEZONES = [
  { label: "UTC-12:00 (Baker Island)", offset: "-12:00" },
  { label: "UTC-11:00 (Pago Pago)", offset: "-11:00" },
  { label: "UTC-10:00 (Honolulu)", offset: "-10:00" },
  { label: "UTC-09:00 (Anchorage)", offset: "-09:00" },
  { label: "UTC-08:00 (Los Angeles)", offset: "-08:00" },
  { label: "UTC-07:00 (Denver)", offset: "-07:00" },
  { label: "UTC-06:00 (Chicago / Mexico City)", offset: "-06:00" },
  { label: "UTC-05:00 (New York / Toronto)", offset: "-05:00" },
  { label: "UTC-04:00 (Santiago / Halifax)", offset: "-04:00" },
  { label: "UTC-03:00 (Sao Paulo / Buenos Aires)", offset: "-03:00" },
  { label: "UTC-02:00 (Mid-Atlantic)", offset: "-02:00" },
  { label: "UTC-01:00 (Azores)", offset: "-01:00" },
  { label: "UTC+00:00 (London / Dublin / UTC)", offset: "+00:00" },
  { label: "UTC+01:00 (Berlin / Paris / Rome)", offset: "+01:00" },
  { label: "UTC+02:00 (Kyiv / Riga / Athens / Cairo)", offset: "+02:00" },
  { label: "UTC+03:00 (Moscow / Minsk / Istanbul)", offset: "+03:00" },
  { label: "UTC+04:00 (Tbilisi / Yerevan / Baku / Dubai)", offset: "+04:00" },
  { label: "UTC+05:00 (Almaty / Tashkent / Yekaterinburg)", offset: "+05:00" },
  { label: "UTC+06:00 (Bishkek / Omsk)", offset: "+06:00" },
  { label: "UTC+07:00 (Bangkok / Krasnoyarsk)", offset: "+07:00" },
  { label: "UTC+08:00 (Singapore / Beijing / Irkutsk)", offset: "+08:00" },
  { label: "UTC+09:00 (Tokyo / Seoul / Yakutsk)", offset: "+09:00" },
  { label: "UTC+10:00 (Sydney / Vladivostok)", offset: "+10:00" },
  { label: "UTC+11:00 (Noumea / Magadan)", offset: "+11:00" },
  { label: "UTC+12:00 (Auckland / Kamchatka)", offset: "+12:00" },
  { label: "UTC+13:00 (Nuku alofa)", offset: "+13:00" },
  { label: "UTC+14:00 (Kiritimati)", offset: "+14:00" },
];

function getDefaultOffset(): string {
  const mins = -new Date().getTimezoneOffset();
  const sign = mins >= 0 ? "+" : "-";
  const abs = Math.abs(mins);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  const candidate = `${sign}${hh}:${mm}`;
  return TIMEZONES.some((tz) => tz.offset === candidate) ? candidate : "+04:00";
}

export function CreateForm() {
  const { t, locale } = useI18n();
  const isEn = locale === "en";
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [preview, setPreview] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState<EventLanguage>("ru");
  const [languageTouched, setLanguageTouched] = useState(false);
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("12");
  const [minute, setMinute] = useState("00");
  const [tzOffset, setTzOffset] = useState("+04:00");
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
    setTzOffset(getDefaultOffset());
  }, []);

  useEffect(() => {
    if (!languageTouched) setLanguage(locale === "en" ? "en" : "ru");
  }, [locale, languageTouched]);

  const ready = title.trim() && preview.trim() && description.trim() && agreed && !pending;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;

    const parsed = new Date(`${date}T${hour}:${minute}:00${tzOffset}`);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setError(t.needFuture);
      return;
    }
    const startsAt = parsed.toISOString();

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
// --- ВТОРАЯ ЧАСТЬ ---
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

    <label className="text-sm text-silver">
      {isEn ? "Time zone" : "Часовой пояс"}
      <select
        value={tzOffset}
        onChange={(event) => setTzOffset(event.target.value)}
        className={`${fieldClass} mt-2`}
      >
        {TIMEZONES.map((tz) => (
          <option key={tz.offset} value={tz.offset}>
            {tz.label}
          </option>
        ))}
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
        <select
          value={hour}
          onChange={(event) => setHour(event.target.value)}
          className={`${fieldClass} mt-2`}
        >
          {hours.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="text-sm text-silver">
        {t.fieldMinute}
        <select
          value={minute}
          onChange={(event) => setMinute(event.target.value)}
          className={`${fieldClass} mt-2`}
        >
          {minutes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
    </fieldset>

    <label className="flex cursor-pointer items-center gap-3 text-sm text-silver">
      <input
        type="checkbox"
        checked={isUnlisted}
        onChange={(event) => setIsUnlisted(event.target.checked)}
        className="h-5 w-5 accent-indigo-600 rounded"
      />
      <span>{isEn ? "Hide from public directory (access by code or link)" : "Скрыть из общего каталога (вход по коду или ссылке)"}</span>
    </label>

    <label className="flex cursor-pointer items-center gap-3 text-sm text-silver">
      <input
        type="checkbox"
        checked={hideCountBefore}
        onChange={(event) => setHideCountBefore(event.target.checked)}
        className="h-5 w-5 accent-indigo-600 rounded"
      />
      <span>{isEn ? "Hide exact counter until Hour X (signal builds up)" : "Скрыть точный счётчик до момента X (сигнал набирает силу)"}</span>
    </label>

    <label className="flex cursor-pointer items-start gap-3 text-sm text-silver">
      <input
        type="checkbox"
        checked={agreed}
        onChange={(event) => setAgreed(event.target.checked)}
        className="mt-1 h-5 w-5 accent-indigo-600 rounded"
      />
      <span className="text-silver">
        {t.agree}{" "}
        <a href="/terms" className="underline decoration-silver underline-offset-4 text-fg hover:text-indigo-400">
          {t.rules}
        </a>
      </span>
    </label>

    {error ? <p className="border border-line bg-card p-3 text-sm">{error}</p> : null}

    <button type="submit" disabled={!ready} className={`${buttonPrimary} w-full sm:w-auto`}>
      {pending ? t.submitting : t.submit}
    </button>
  </form>
);
}
