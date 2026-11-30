"use client";

import { useEffect, useState } from "react";

export function useNow() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    let stop = false;
    let offset = 0;
    const tick = () => setNow(Date.now() + offset);
    tick();
    const started = Date.now();
    fetch("/api/time", { cache: "no-store" })
      .then((response) => response.json())
      .then((body: { now?: number }) => {
        if (stop || typeof body.now !== "number") return;
        const arrived = Date.now();
        offset = body.now + (arrived - started) / 2 - arrived;
        tick();
      })
      .catch(() => {});
    const id = window.setInterval(tick, 250);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);

  return now;
}
