export type Locale = "ru" | "en";
export type ThemeName = "dark" | "light";
export type EventLanguage = "ru" | "en" | "global";
export type EventSource = "remote" | "local" | "demo";
export type Phase = "before" | "live" | "after";
export type ReportReason = "spam" | "violence" | "fraud" | "other";

export type SquareEvent = {
  id: string;
  room_code: string;
  title: string;
  preview: string;
  description: string;
  language: EventLanguage;
  starts_at: string;
  intent_count: number;
  participation_count: number;
  result_hash: string | null;
  is_featured: boolean;
  is_unlisted: boolean;
  hide_count_before: boolean;
  created_at: string;
  source: EventSource;
};

export type EventRow = Omit<SquareEvent, "source">;

export type EventInput = {
  title: string;
  preview: string;
  description: string;
  language: EventLanguage;
  starts_at: string;
  is_unlisted: boolean;
  hide_count_before: boolean;
};

export type EventsLoad = {
  events: SquareEvent[];
  mode: "live" | "demo";
  reason: "ok" | "empty" | "offline";
};
