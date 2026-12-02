"use client";

import { useEffect } from "react";
import { countdownParts, pad } from "@/lib/time";
import { soundManager } from "@/lib/sound";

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
  const days = parts ? parts.days : 0;
  const hours = parts ? parts.hours : 0;
  const minutes = parts ? parts.minutes : 0;
  const seconds = parts ? parts.seconds : 0;

  const isRunning = parts !== null;
  const currentSec = now !== null && isRunning ? Math.floor(now / 1000) : null;

  useEffect(() => {
    if (currentSec !== null) {
      soundManager.playTick();
    }
  }, [currentSec]);

  let daysColor = "text-[#9CA3AF]";
  let hoursColor = "text-[#9CA3AF]";
  let minutesColor = "text-[#38BDF8]";
  let secondsColor = "text-[#6366F1]";

  if (days > 0) {
    daysColor = "text-[#9CA3AF]";
    hoursColor = "text-[#9CA3AF]";
    minutesColor = "text-[#38BDF8]";
    secondsColor = "text-[#6366F1]";
  } else if (hours > 0) {
    daysColor = "text-[#9CA3AF]/50";
    hoursColor = "text-[#9CA3AF]";
    minutesColor = "text-[#38BDF8]";
    secondsColor = "text-[#6366F1]";
  } else if (minutes > 0) {
    daysColor = "text-[#9CA3AF]/50";
    hoursColor = "text-[#9CA3AF]/50";
    minutesColor = "text-[#38BDF8]";
    secondsColor = "text-[#6366F1]";
  } else {
    daysColor = "text-[#9CA3AF]/50";
    hoursColor = "text-[#9CA3AF]/50";
    minutesColor = "text-[#9CA3AF]/50";
    secondsColor = "text-[#6366F1]";
  }

  const isLastTenSeconds = isRunning && days === 0 && hours === 0 && minutes === 0 && seconds <= 10;
  if (isLastTenSeconds) {
    secondsColor = "text-[#6366F1] font-black animate-bounce";
  }

  const cells = [
    { label: labels.days, value: parts ? String(parts.days) : "--", color: daysColor },
    { label: labels.hours, value: parts ? pad(parts.hours) : "--", color: hoursColor },
    { label: labels.minutes, value: parts ? pad(parts.minutes) : "--", color: minutesColor },
    { label: labels.seconds, value: parts ? pad(parts.seconds) : "--", color: secondsColor },
  ];

  return (
    <div
      className="grid grid-cols-4 gap-2 card-rim p-2 rounded-2xl bg-card"
      aria-label={`${cells.map((cell) => `${cell.value} ${cell.label}`).join(", ")}`}
    >
      {cells.map((cell) => (
        <div
          key={cell.label}
          className="border border-line px-1 py-3 text-center sm:px-3 rounded-xl transition-all duration-300 bg-bg"
        >
          <div className={`text-3xl font-bold tabular-nums sm:text-5xl ${cell.color}`}>{cell.value}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[0.18em] sm:text-xs text-silver">{cell.label}</div>
        </div>
      ))}
    </div>
  );
}
