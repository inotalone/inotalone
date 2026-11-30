"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

export function QrPanel({ value, size = 196 }: { value: string; size?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} data-qr-root className="inline-block bg-white p-3">
      <QRCodeCanvas value={value} size={size} bgColor="#FFFFFF" fgColor="#0A0A0A" level="M" includeMargin={false} />
    </div>
  );
}

export function downloadQr(scope: ParentNode | null, filename: string) {
  const canvas = scope?.querySelector("canvas");
  if (!canvas) return;
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = filename;
  link.click();
}
