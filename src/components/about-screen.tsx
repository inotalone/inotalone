"use client";

import { useEffect, useState } from "react";
import { donationWallets } from "@/config/donations";
import { useI18n } from "@/components/providers";
import { copyText } from "@/lib/format";

export function AboutScreen() {
  const { t } = useI18n();
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${t.aboutTitle} — INOTALONE`;
  }, [t.aboutTitle]);

  async function onCopy(id: string, address: string) {
    const ok = await copyText(address);
    if (!ok) return;
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1600);
  }

  return (
    <div className="flex flex-col gap-10">
      <header>
        <p className="text-xs uppercase tracking-[0.18em] text-silver">{t.slogan}</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-6xl">{t.aboutTitle}</h1>
      </header>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-3xl">{t.manifestoTitle}</h2>
        {t.paragraphs.map((paragraph) => (
          <p key={paragraph} className="max-w-3xl text-base leading-relaxed text-silver">
            {paragraph}
          </p>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-3xl">{t.howTitle}</h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <ol className="flex flex-col gap-3 border border-line bg-card p-4">
            <li className="text-xs uppercase tracking-[0.16em] text-silver">{t.forCreators}</li>
            {t.creatorSteps.map((step, index) => (
              <li key={step.title}>
                <p className="font-bold">
                  {index + 1}. {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-silver">{step.text}</p>
              </li>
            ))}
          </ol>
          <ol className="flex flex-col gap-3 border border-line bg-card p-4">
            <li className="text-xs uppercase tracking-[0.16em] text-silver">{t.forPeople}</li>
            {t.peopleSteps.map((step, index) => (
              <li key={step.title}>
                <p className="font-bold">
                  {index + 1}. {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-silver">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-3xl">{t.faqTitle}</h2>
        {t.faq.map((item) => (
          <details key={item.q} className="border border-line bg-card p-4">
            <summary className="cursor-pointer text-base font-bold">{item.q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-silver">{item.a}</p>
          </details>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-3xl">{t.roadmapTitle}</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          {t.roadmap.map((item) => (
            <article key={item.version} className="border border-line bg-card p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-silver">
                {item.version} · {item.status === "now" ? t.versionNow : item.status === "soon" ? t.versionSoon : t.versionLater}
              </p>
              <h3 className="mt-3 text-xl font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-silver">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="support" className="scroll-mt-28 border border-line bg-card p-4 sm:p-6">
        <h2 className="font-display text-3xl">{t.donateTitle}</h2>
        <p className="mt-3 text-lg">{t.donateLead}</p>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-silver">{t.donateNote}</p>
        <div className="mt-5 grid gap-3 lg:grid-cols-2">
          {donationWallets.map((wallet) => (
            <article key={wallet.id} className="border border-line p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-silver">
                {wallet.asset} · {wallet.network}
              </p>
              {wallet.address ? (
                <>
                  <p className="mt-3 break-all text-sm">{wallet.address}</p>
                  <button
                    type="button"
                    onClick={() => void onCopy(wallet.id, wallet.address)}
                    className="mt-4 inline-flex min-h-12 items-center border border-line px-4"
                  >
                    {copied === wallet.id ? t.copied : t.copyAddress}
                  </button>
                </>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-silver">{t.walletMissing}</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
