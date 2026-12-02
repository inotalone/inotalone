"use client";

import { forwardRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { useI18n } from "@/components/providers";

export const StoryCard = forwardRef<
  HTMLDivElement,
  {
    title: string;
    when: string;
    count: number;
    phrase: string;
    hash: string;
    url: string;
    kicker: string;
    slogan: string;
  }
>(function StoryCard({ title, when, count, phrase, hash, url }, ref) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const host = typeof window !== "undefined" ? window.location.host : "inotalone.com";

  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1920,
        background: "radial-gradient(circle at 50% 42%, #181B29 0%, #0A0B0E 70%)",
        color: "#F3F4F6",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "110px 84px 96px",
        boxSizing: "border-box",
        textAlign: "center",
      }}
    >
      {/* Верхний блок: один логотип, белый слоган и короткая подпись */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div
          style={{
            fontSize: 74,
            fontWeight: 900,
            letterSpacing: "0.06em",
            lineHeight: 1,
          }}
        >
          <span style={{ color: "#9CA3AF" }}>I</span>
          <span style={{ color: "#38BDF8" }}>NOT</span>
          <span style={{ color: "#818CF8" }}>ALONE</span>
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "0.28em",
            textTransform: "uppercase",
            color: "#FFFFFF",
          }}
        >
          {isEn ? "STRENGTH OF UNITY" : "СИЛА ЕДИНСТВА"}
        </div>
        <div style={{ fontSize: 24, color: "#9CA3AF", maxWidth: 760, marginTop: 6 }}>
          {isEn
            ? "An independent open tool for shared presence"
            : "Независимый открытый инструмент сопричастности"}
        </div>
      </div>

      {/* Центральный блок: вопрос, я не один, крупная цифра */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 34,
        }}
      >
        <div style={{ fontSize: 26, color: "#9CA3AF", letterSpacing: "0.04em" }}>
          {isEn ? "On the question:" : "По вопросу:"}
        </div>
        <div
          style={{
            fontSize: 56,
            fontWeight: 700,
            lineHeight: 1.24,
            color: "#FFFFFF",
            maxWidth: 900,
            wordBreak: "break-word",
          }}
        >
          {title}
        </div>

        <div
          style={{
            marginTop: 24,
            fontSize: 52,
            fontWeight: 800,
            color: "#818CF8",
            letterSpacing: "0.02em",
          }}
        >
          {phrase || (isEn ? "I am not alone" : "Я не один")}
        </div>

        <div
          style={{
            marginTop: 12,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 30, color: "#D1D5DB", fontWeight: 500 }}>
            {isEn ? "We were:" : "Нас было:"}
          </div>
          <div
            style={{
              fontSize: 156,
              fontWeight: 900,
              lineHeight: 1,
              color: "#FFFFFF",
              textShadow: "0 0 60px rgba(99, 102, 241, 0.55)",
            }}
          >
            {count.toLocaleString(isEn ? "en-US" : "ru-RU")}
          </div>
          <div style={{ fontSize: 24, color: "#9CA3AF", marginTop: 8 }}>{when}</div>
        </div>
      </div>

      {/* Нижний блок: крупный QR по центру, водяной знак сайта и SHA-256 */}
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 24,
        }}
      >
        <div
          style={{
            background: "#FFFFFF",
            padding: 22,
            borderRadius: 28,
            boxShadow: "0 0 40px rgba(99, 102, 241, 0.35)",
          }}
        >
          <QRCodeCanvas value={url} size={240} bgColor="#FFFFFF" fgColor="#0B0D14" />
        </div>

        <div
          style={{
            fontSize: 26,
            fontWeight: 600,
            letterSpacing: "0.14em",
            color: "rgba(255, 255, 255, 0.48)",
            marginTop: 6,
          }}
        >
          {host}
        </div>

        {hash ? (
          <div
            style={{
              fontSize: 18,
              fontFamily: "monospace",
              color: "#6B7280",
              maxWidth: 880,
              wordBreak: "break-all",
            }}
          >
            SHA-256: {hash}
          </div>
        ) : null}
      </div>
    </div>
  );
});
