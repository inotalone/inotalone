"use client";

import { useI18n } from "@/components/providers";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center ${className}`}>
      <div className="font-sans text-xl font-extrabold tracking-tight sm:text-2xl">
        <span style={{ color: "#94A3B8" }}>I</span>
        <span style={{ color: "#6366F1" }}>NOT</span>
        <span style={{ color: "#A855F7" }}>ALONE</span>
      </div>
    </div>
  );
}
