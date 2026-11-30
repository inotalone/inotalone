"use client";

import { useEffect } from "react";
import { useI18n } from "@/components/providers";

export function TermsScreen() {
  const { t } = useI18n();

  useEffect(() => {
    document.title = `${t.termsTitle} — INOTALONE`;
  }, [t.termsTitle]);

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="font-display text-4xl leading-tight sm:text-6xl">{t.termsTitle}</h1>
        <p className="mt-3 text-sm text-silver">{t.termsUpdated}</p>
      </header>
      <p className="border border-line bg-card p-4 text-sm leading-relaxed">{t.paragraphs[2]}</p>
      {t.terms.map((section) => (
        <section key={section.title}>
          <h2 className="text-xl font-bold">{section.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-silver">{section.text}</p>
        </section>
      ))}
    </article>
  );
}
