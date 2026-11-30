import { makeDemoEvents } from "@/lib/demo";
import { getDeviceId, hasFlag, setFlag } from "@/lib/device";
import { outcomeHash } from "@/lib/format";
import { getSupabase } from "@/lib/supabase";
import type { EventInput, EventRow, EventSource, EventsLoad, ReportReason, SquareEvent } from "@/lib/types";

const LOCAL_KEY = "inotalone-local-events";

function merge(remote: SquareEvent[], local: SquareEvent[]): SquareEvent[] {
  const map = new Map<string, SquareEvent>();
  for (const item of local) {
    map.set(item.id, item);
  }
  for (const item of remote) {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return [...map.values()];
}

export function mapRow(row: EventRow, source: EventSource): SquareEvent {
  return {
    id: row.id,
    room_code: row.room_code,
    title: row.title,
    preview: row.preview,
    description: row.description,
    language: row.language,
    starts_at: row.starts_at,
    intent_count: Number(row.intent_count ?? 0),
    participation_count: Number(row.participation_count ?? 0),
    result_hash: row.result_hash ?? null,
    is_featured: Boolean(row.is_featured),
    is_unlisted: Boolean(row.is_unlisted),
    hide_count_before: Boolean(row.hide_count_before),
    created_at: row.created_at,
    source,
  };
}

function readLocalEvents(): SquareEvent[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EventRow[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => mapRow(row, "local"));
  } catch {
    return [];
  }
}

function writeLocalEvents(events: SquareEvent[]) {
  const rows: EventRow[] = events.map(({ source: _source, ...row }) => row);
  localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
  window.dispatchEvent(new CustomEvent("inotalone-sync"));
}

function upsertLocal(event: SquareEvent) {
  const events = readLocalEvents().filter((item) => item.id !== event.id);
  events.push({ ...event, source: "local" });
  writeLocalEvents(events);
}

function isDuplicate(error: { code?: string; message?: string }) {
  return error.code === "23505" || /duplicate key/i.test(error.message ?? "");
}

function isMissingSchema(error: { code?: string; message?: string }) {
  return error.code === "PGRST205" || error.code === "42P01" || /schema cache/i.test(error.message ?? "");
}

export async function loadEvents(): Promise<EventsLoad> {
  const local = readLocalEvents();
  const supabase = getSupabase();
  if (!supabase) {
    return { events: merge(makeDemoEvents(), local), mode: "demo", reason: "offline" };
  }
  try {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("is_unlisted", false)
      .order("starts_at", { ascending: true })
      .limit(500);
    if (error) throw error;
    const remote = ((data ?? []) as EventRow[]).map((row) => mapRow(row, "remote"));
    if (remote.length === 0) {
      return { events: merge(makeDemoEvents(), local), mode: "demo", reason: "empty" };
    }
    return { events: merge(remote, local), mode: "live", reason: "ok" };
  } catch (error) {
    const reason = isMissingSchema(error as { code?: string; message?: string }) ? "empty" : "offline";
    return { events: merge(makeDemoEvents(), local), mode: "demo", reason };
  }
}

export async function getEvent(id: string): Promise<{ event: SquareEvent | null; mode: "live" | "demo" }> {
  const supabase = getSupabase();
  const localEvents = readLocalEvents();
  const foundLocal = localEvents.find((item) => item.id === id);

  if (!supabase) {
    if (foundLocal) return { event: foundLocal, mode: "demo" };
    const demo = makeDemoEvents().find((item) => item.id === id) || null;
    return { event: demo, mode: "demo" };
  }

  try {
    const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (data) {
      const remote = mapRow(data as EventRow, "remote");
      return { event: remote, mode: "live" };
    }
  } catch {
    // Fall back to local/demo if remote query fails
  }

  if (foundLocal) return { event: foundLocal, mode: "demo" };
  const demo = makeDemoEvents().find((item) => item.id === id) || null;
  return { event: demo, mode: "demo" };
}

export async function getEventByCode(code: string): Promise<SquareEvent | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from("events").select("*").eq("room_code", code).maybeSingle();
    if (error || !data) return null;
    return mapRow(data as EventRow, "remote");
  } catch {
    return null;
  }
}

export async function getMainEvent(): Promise<SquareEvent | null> {
  const supabase = getSupabase();
  if (!supabase) return makeDemoEvents()[0];
  try {
    const { data, error } = await supabase
      .from("events")
      .select("*")
      .eq("is_unlisted", false)
      .gt("starts_at", new Date().toISOString())
      .order("intent_count", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return mapRow(data as EventRow, "remote");
  } catch {
    return null;
  }
}

export async function createEvent(input: EventInput): Promise<{ event: SquareEvent; mode: "live" | "demo" }> {
  const id = crypto.randomUUID();
  const room_code = Math.floor(1000 + Math.random() * 9000).toString();
  const created_at = new Date().toISOString();
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("events")
        .insert({
          id,
          room_code,
          title: input.title,
          preview: input.preview,
          description: input.description,
          language: input.language,
          starts_at: input.starts_at,
          is_unlisted: input.is_unlisted,
          hide_count_before: input.hide_count_before,
        })
        .select("*")
        .single();
      if (error) throw error;
      return { event: mapRow(data as EventRow, "remote"), mode: "live" };
    } catch {
      // Fall through to a browser-only event so the form still finishes.
    }
  }
  const event: SquareEvent = {
    id,
    room_code,
    ...input,
    intent_count: 0,
    participation_count: 0,
    result_hash: null,
    is_featured: false,
    created_at,
    source: "local",
  };
  upsertLocal(event);
  return { event, mode: "demo" };
}

async function refetch(id: string, fallback: SquareEvent) {
  const supabase = getSupabase();
  if (!supabase) return fallback;
  const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (error || !data) return fallback;
  return mapRow(data as EventRow, "remote");
}

export async function registerIntent(event: SquareEvent) {
  if (hasFlag("intent", event.id)) return event;
  if (event.source === "remote") {
    const supabase = getSupabase();
    if (!supabase) throw new Error("offline");
    const { error } = await supabase.from("intents").insert({
      event_id: event.id,
      device_id: getDeviceId(),
    });
    if (error && !isDuplicate(error)) throw error;
    setFlag("intent", event.id);
    return refetch(event.id, event);
  }
  setFlag("intent", event.id);
  const next = { ...event, intent_count: event.intent_count + 1 };
  if (event.source === "local") upsertLocal(next);
  return next;
}

export async function registerPresence(event: SquareEvent) {
  if (hasFlag("presence", event.id)) return event;
  if (event.source === "remote") {
    const supabase = getSupabase();
    if (!supabase) throw new Error("offline");
    const { error } = await supabase.from("participations").insert({
      event_id: event.id,
      device_id: getDeviceId(),
    });
    if (error && !isDuplicate(error)) throw error;
    setFlag("presence", event.id);
    return refetch(event.id, event);
  }
  setFlag("presence", event.id);
  const next = { ...event, participation_count: event.participation_count + 1 };
  if (event.source === "local") upsertLocal(next);
  return next;
}

export async function finalizeEvent(event: SquareEvent) {
  if (event.result_hash) {
    return { hash: event.result_hash, count: event.participation_count, event };
  }
  if (event.source === "remote") {
    const supabase = getSupabase();
    if (supabase) {
      const { data, error } = await supabase.rpc("finalize_event", { p_event_id: event.id });
      if (!error && data && typeof data === "object" && "hash" in data) {
        const payload = data as { hash?: string; count?: number };
        if (payload.hash) {
          const next = {
            ...event,
            result_hash: payload.hash,
            participation_count: Number(payload.count ?? event.participation_count),
          };
          return { hash: payload.hash, count: next.participation_count, event: next };
        }
      }
    }
  }
  const hash = await outcomeHash(event.id, event.starts_at, event.participation_count);
  const next = { ...event, result_hash: hash };
  if (event.source === "local") upsertLocal(next);
  return { hash, count: event.participation_count, event: next };
}

export async function sendReport(event: SquareEvent, reason: ReportReason, details: string) {
  if (hasFlag("report", event.id)) return "sent" as const;
  if (event.source === "remote") {
    const supabase = getSupabase();
    if (!supabase) throw new Error("offline");
    const { error } = await supabase.from("reports").insert({
      event_id: event.id,
      reason,
      details: details.trim() || null,
      device_id: getDeviceId(),
    });
    if (error && !isDuplicate(error)) throw error;
    setFlag("report", event.id);
    return "sent" as const;
  }
  setFlag("report", event.id);
  return "local" as const;
}
