import type { Phase } from "@/lib/types";

export const PRESENCE_WINDOW_MS = 15_000;

export function phaseOf(startsAt: string, now: number): Phase {
  const start = new Date(startsAt).getTime();
  if (Number.isNaN(start)) return "after";
  if (now < start) return "before";
  if (now < start + PRESENCE_WINDOW_MS) return "live";
  return "after";
}

export function countdownParts(startsAt: string, now: number) {
  const diff = Math.max(0, new Date(startsAt).getTime() - now);
  const total = Math.floor(diff / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return { days, hours, minutes, seconds };
}

export function windowSecondsLeft(startsAt: string, now: number) {
  const end = new Date(startsAt).getTime() + PRESENCE_WINDOW_MS;
  return Math.max(0, Math.ceil((end - now) / 1000));
}

export function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function nextFiveMinuteSlot(from = new Date()) {
  const next = new Date(from);
  next.setSeconds(0, 0);
  const minutes = next.getMinutes();
  const add = 5 - (minutes % 5 || 5);
  next.setMinutes(minutes + (minutes % 5 === 0 ? 5 : add));
  return next;
}

export function combineLocalSlot(date: string, hour: string, minute: string) {
  const [year, month, day] = date.split("-").map(Number);
  const local = new Date(year, (month ?? 1) - 1, day ?? 1, Number(hour), Number(minute), 0, 0);
  return local.toISOString();
}

export function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
}
