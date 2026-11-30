"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { en, ru, type Dictionary } from "@/lib/dictionaries";
import type { Locale, ThemeName } from "@/lib/types";

type I18nValue = {
  locale: Locale;
  t: Dictionary;
  theme: ThemeName;
  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
};

const I18nContext = createContext<I18nValue | null>(null);

export function Providers({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ru");
  const [theme, setTheme] = useState<ThemeName>("dark");

  useEffect(() => {
    const storedTheme = document.documentElement.getAttribute("data-theme");
    if (storedTheme === "light" || storedTheme === "dark") setTheme(storedTheme);

    const storedLocale = localStorage.getItem("inotalone-locale");
    const next: Locale =
      storedLocale === "en" || storedLocale === "ru"
        ? storedLocale
        : navigator.language.toLowerCase().startsWith("en")
          ? "en"
          : "ru";
    setLocaleState(next);
    localStorage.setItem("inotalone-locale", next);
    document.documentElement.lang = next;
  }, []);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    localStorage.setItem("inotalone-locale", next);
    document.documentElement.lang = next;
  };

  const toggleTheme = () => {
    const next: ThemeName = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("inotalone-theme", next);
  };

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: locale === "en" ? en : ru,
      theme,
      setLocale,
      toggleTheme,
    }),
    [locale, theme],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside Providers");
  return value;
}

export function peopleLine(locale: Locale, count: number, title?: string) {
  if (locale === "en") {
    const tPart = title ? ` on "${title}"` : "";
    return count === 1
      ? `I am not alone.${tPart} 1 person with you`
      : `I am not alone.${tPart} ${count} people with you`;
  }
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  const word = abs > 10 && abs < 20 ? "человек" : last >= 2 && last <= 4 ? "человека" : "человек";
  const tPart = title ? ` По вопросу «${title}»` : "";
  return `Я не один.${tPart} Нас было ${count} ${word}`.trim();
}
