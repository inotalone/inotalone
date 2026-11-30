"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers";
import { Logo } from "@/components/logo";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-silver sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <span className="mt-2 block">
            {t.square}. {t.slogan}.
          </span>
          <span className="mt-1 block">{t.footerNote}</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/about" className="underline decoration-line underline-offset-4">
            {t.about}
          </Link>
          <Link href="/about#support" className="underline decoration-line underline-offset-4">
            {t.support}
          </Link>
          <Link href="/terms" className="underline decoration-line underline-offset-4">
            {t.rules}
          </Link>
        </div>
      </div>
    </footer>
  );
}
