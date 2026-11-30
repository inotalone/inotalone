const DEVICE_KEY = "inotalone-device-id";

export function getDeviceId() {
  const existing = localStorage.getItem(DEVICE_KEY);
  if (existing) return existing;
  const created = crypto.randomUUID();
  localStorage.setItem(DEVICE_KEY, created);
  return created;
}

export function flagKey(kind: "intent" | "presence" | "report", eventId: string) {
  return `inotalone-${kind}:${eventId}`;
}

export function hasFlag(kind: "intent" | "presence" | "report", eventId: string) {
  return localStorage.getItem(flagKey(kind, eventId)) === "1";
}

export function setFlag(kind: "intent" | "presence" | "report", eventId: string) {
  localStorage.setItem(flagKey(kind, eventId), "1");
}
