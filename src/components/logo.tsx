"use client";

import { useI18n } from "@/components/providers";

export function Logo({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="font-sans text-xl font-extrabold tracking-tight sm:text-2xl">
        <span style={{ color: "#9CA3AF" }}>I</span>
        <span style={{ color: "#38BDF8" }}>NOT</span>
        <span style={{ color: "#818CF8" }}>ALONE</span>
      </div>
      <div className="text-[10px] uppercase tracking-[0.2em] font-semibold mt-0.5" style={{ color: "#FFFFFF" }}>
        {t.slogan}
      </div>
    </div>
  );
}
