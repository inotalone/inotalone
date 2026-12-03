import { ImageResponse } from "next/og";

export const alt = "INOTALONE — Сила единства";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let title = "Синхронное присутствие в назначенную секунду";
  let preview = "Анонимный независимый инструмент консенсуса";
  let startsAt = "";
  let language = "ru";
  let roomCode = "";
  let intentCount = 0;
  let participationCount = 0;
  let hideCountBefore = false;

  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/events?id=eq.${encodeURIComponent(id)}&select=title,preview,starts_at,language,room_code,intent_count,participation_count,hide_count_before`,
        {
          headers: {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        const rows = (await res.json()) as Array<{
          title?: string;
          preview?: string;
          starts_at?: string;
          language?: string;
          room_code?: string;
          intent_count?: number;
          participation_count?: number;
          hide_count_before?: boolean;
        }>;
        const row = rows?.[0];
        if (row?.title) title = row.title;
        if (row?.preview !== undefined) preview = row.preview ?? "";
        if (row?.starts_at) startsAt = row.starts_at;
        if (row?.language) language = row.language;
        if (row?.room_code) roomCode = row.room_code;
        if (typeof row?.intent_count === "number") intentCount = row.intent_count;
        if (typeof row?.participation_count === "number") participationCount = row.participation_count;
        if (typeof row?.hide_count_before === "boolean") hideCountBefore = row.hide_count_before;
      }
    } catch {
      // Fallback visual
    }
  }
  const isEn = language === "en";
  const startsMs = startsAt ? new Date(startsAt).getTime() : 0;
  const isAfter = startsMs > 0 && Date.now() > startsMs + 15000;

  const formattedWhen = startsAt
    ? new Intl.DateTimeFormat(isEn ? "en-US" : "ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(new Date(startsAt)) + " UTC"
    : "";

  const displayCount = isAfter ? participationCount : intentCount;
  const countLabel = isAfter
    ? isEn
      ? "PARTICIPATED"
      : "УЧАСТВОВАЛИ"
    : isEn
      ? "READY"
      : "ГОТОВЫ";
  const showCount = startsAt !== "" && (!hideCountBefore || isAfter);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 68px",
          background: "radial-gradient(circle at 50% 45%, #1A1E2E 0%, #0A0B0E 78%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <div style={{ display: "flex", fontSize: 40, fontWeight: 900, letterSpacing: "0.06em" }}>
                <span style={{ color: "#9CA3AF" }}>I</span>
                <span style={{ color: "#38BDF8" }}>NOT</span>
                <span style={{ color: "#818CF8" }}>ALONE</span>
              </div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.24em",
                  color: "#FFFFFF",
                }}
              >
                {isEn ? "STRENGTH OF UNITY" : "СИЛА ЕДИНСТВА"}
              </div>
            </div>
            <div style={{ fontSize: 17, color: "#9CA3AF" }}>
              {isEn
                ? "Anonymous, independent consensus tool"
                : "Анонимный независимый инструмент консенсуса"}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: 999,
              border: "1px solid rgba(99, 102, 241, 0.5)",
              background: "rgba(99, 102, 241, 0.15)",
              color: "#818CF8",
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.08em",
            }}
          >
            {roomCode ? `#${roomCode}` : isEn ? "15-SEC WINDOW" : "ОКНО 15 СЕК"}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 1060 }}>
          <div
            style={{
              fontSize: title.length > 65 ? 42 : 52,
              fontWeight: 800,
              lineHeight: 1.16,
              color: "#FFFFFF",
            }}
          >
            {title.length > 110 ? `${title.slice(0, 107)}...` : title}
          </div>
          {preview ? (
            <div
              style={{
                fontSize: 26,
                fontWeight: 600,
                lineHeight: 1.35,
                color: "#38BDF8",
              }}
            >
              {preview.length > 150 ? `${preview.slice(0, 147)}...` : preview}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 20,
            fontSize: 22,
            color: "#9CA3AF",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            {formattedWhen ? <div style={{ color: "#FFFFFF", fontWeight: 600 }}>{formattedWhen}</div> : null}
            {showCount ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#38BDF8", fontWeight: 700 }}>
                <span>{displayCount}</span>
                <span style={{ fontSize: 16, letterSpacing: "0.12em", color: "#9CA3AF" }}>{countLabel}</span>
              </div>
            ) : null}
          </div>
          <div style={{ color: "#818CF8", fontWeight: 600, fontSize: 18 }}>SHA-256 CONSENSUS</div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
