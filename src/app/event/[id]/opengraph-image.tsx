import { ImageResponse } from "next/og";

export const alt = "INOTALONE — Сила единства";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let title = "Синхронное присутствие в назначенную секунду";
  let preview = "Независимый открытый инструмент сопричастности";
  let startsAt = "";
  let language = "ru";

  if (supabaseUrl && supabaseKey) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/events?id=eq.${encodeURIComponent(id)}&select=title,preview,starts_at,language`,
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
        }>;
        const row = rows?.[0];
        if (row?.title) title = row.title;
        if (row?.preview) preview = row.preview;
        if (row?.starts_at) startsAt = row.starts_at;
        if (row?.language) language = row.language;
      }
    } catch {
      // Fallback visual
    }
  }

  const isEn = language === "en";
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

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px",
          background: "radial-gradient(circle at 50% 45%, #1A1E2E 0%, #0A0B0E 78%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 900, letterSpacing: "0.06em" }}>
              <span style={{ color: "#9CA3AF" }}>I</span>
              <span style={{ color: "#38BDF8" }}>NOT</span>
              <span style={{ color: "#818CF8" }}>ALONE</span>
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.26em",
                color: "#FFFFFF",
              }}
            >
              {isEn ? "STRENGTH OF UNITY" : "СИЛА ЕДИНСТВА"}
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
            {isEn ? "15-SECOND SYNC WINDOW" : "15-СЕКУНДНОЕ ОКНО"}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 1040 }}>
          <div
            style={{
              fontSize: title.length > 65 ? 44 : 56,
              fontWeight: 800,
              lineHeight: 1.18,
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>
          {preview ? (
            <div
              style={{
                fontSize: 28,
                fontWeight: 600,
                lineHeight: 1.35,
                color: "#38BDF8",
              }}
            >
              {preview.length > 130 ? `${preview.slice(0, 127)}...` : preview}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 22,
            fontSize: 22,
            color: "#9CA3AF",
          }}
        >
          <div>{formattedWhen}</div>
          <div style={{ color: "#818CF8", fontWeight: 600 }}>SHA-256 CONSENSUS</div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
