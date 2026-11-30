"use client";

import { forwardRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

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
    logo: string;
  }
>(function StoryCard({ title, when, count, phrase, hash, url, kicker, logo }, ref) {
  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1080,
        background: "#0A0A0A",
        color: "#FFFFFF",
        boxSizing: "border-box",
        padding: 48,
        fontFamily: 'var(--font-courier), "Courier New", monospace',
      }}
    >
      <div
        style={{
          height: "100%",
          border: "2px solid #C0C0C0",
          boxSizing: "border-box",
          padding: 56,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-lines), sans-serif",
            fontSize: 64,
            lineHeight: 1,
            letterSpacing: 1,
          }}
        >
          {logo}
        </div>
        <div style={{ marginTop: 18, color: "#C0C0C0", letterSpacing: 6, fontSize: 22 }}>{kicker.toUpperCase()}</div>
        <div style={{ marginTop: 48, fontSize: 54, lineHeight: 1.15, fontWeight: 700, maxHeight: 250, overflow: "hidden" }}>
          {title}
        </div>
        <div style={{ marginTop: 20, color: "#C0C0C0", fontSize: 28 }}>{when}</div>
        <div style={{ marginTop: "auto", fontSize: 150, lineHeight: 0.9, fontWeight: 700 }}>{count}</div>
        <div style={{ marginTop: 12, fontSize: 32 }}>{phrase}</div>
        <div style={{ marginTop: 36, display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 }}>
          <div style={{ color: "#C0C0C0", fontSize: 16, lineHeight: 1.4, wordBreak: "break-all", maxWidth: 640 }}>
            SHA-256
            <br />
            {hash || "—"}
          </div>
          <div style={{ background: "#FFFFFF", padding: 12 }}>
            <QRCodeCanvas value={url} size={210} bgColor="#FFFFFF" fgColor="#0A0A0A" level="M" includeMargin={false} />
          </div>
        </div>
      </div>
    </div>
  );
});
