"use client";

import { Check, Copy, Mail } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/components/providers";

export function Footer() {
  const { t, locale } = useI18n();
  const isEn = locale === "en";
  const [copied, setCopied] = useState(false);

  const termsLabel =
    typeof t.terms === "string"
      ? t.terms
      : (t.terms as { title?: string })?.title || (isEn ? "Terms" : "Правила");

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText("inotalone@proton.me");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <footer className="mt-20 border-t border-white/10 bg-[#0F1115] py-10 text-xs text-[#9CA3AF]">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
        <div className="flex flex-col items-center gap-1 sm:items-start">
          <div className="font-display text-sm font-bold tracking-wider">
            <span className="text-[#9CA3AF]">I</span>
            <span className="text-[#38BDF8]">NOT</span>
            <span className="text-[#818CF8]">ALONE</span>
          </div>
          <div className="text-white">
            {isEn ? "Strength of Unity" : "Сила единства"}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/" className="transition-colors hover:text-white">
            {typeof t.home === "string" ? t.home : isEn ? "Home" : "Главная"}
          </Link>
          <Link href="/about" className="transition-colors hover:text-white">
            {typeof t.about === "string" ? t.about : isEn ? "About & Roadmap" : "О проекте и Roadmap"}
          </Link>
          <Link href="/terms" className="transition-colors hover:text-white">
            {termsLabel}
          </Link>
          <div className="flex items-center gap-2">
            <a
              href="mailto:inotalone@proton.me"
              className="inline-flex items-center gap-1.5 text-white underline decoration-[#9CA3AF] underline-offset-4 transition-colors hover:text-[#818CF8]"
            >
              <Mail size={14} className="text-[#818CF8]" />
              <span>inotalone@proton.me</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyEmail()}
              aria-label={isEn ? "Copy email" : "Скопировать почту"}
              title={isEn ? "Copy email" : "Скопировать почту"}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-white/15 bg-white/5 text-[#9CA3AF] transition-colors hover:border-[#6366F1] hover:text-white"
            >
              {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
