"use client";

import { countdownParts, pad } from "@/lib/time";

type Labels = {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

export function Countdown({
  startsAt,
  now,
  labels,
}: {
  startsAt: string;
  now: number | null;
  labels: Labels;
}) {
  const parts = now === null ? null : countdownParts(startsAt, now);
  const cells = [
    { label: labels.days, value: parts ? String(parts.days) : "--" },
    { label: labels.hours, value: parts ? pad(parts.hours) : "--" },
    { label: labels.minutes, value: parts ? pad(parts.minutes) : "--" },
    { label: labels.seconds, value: parts ? pad(parts.seconds) : "--" },
  ];

  return (
    <div className="grid grid-cols-4 gap-2" aria-label={`${cells.map((cell) => `${cell.value} ${cell.label}`).join(", ")}`}>
      {cells.map((cell) => (
        <div key={cell.label} className="border border-line bg-bg px-1 py-3 text-center sm:px-3">
          <div className="text-3xl font-bold tabular-nums text-fg sm:text-5xl">{cell.value}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-silver sm:text-xs">{cell.label}</div>
        </div>
      ))}
    </div>
  );
}
