"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";

export function QrPanel({ value, size = 260, locale }: { value: string; size?: number; locale?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={ref}
      data-qr-root
      className="flex aspect-square w-full items-center justify-center rounded-xl bg-white p-4 sm:block sm:aspect-auto sm:h-[220px] sm:w-[220px] sm:rounded-none sm:p-3"
    >
      <QRCodeCanvas
        value={value}
        size={size}
        bgColor="#FFFFFF"
        fgColor="#0A0A0A"
        level="M"
        includeMargin={false}
        className="!h-full !w-full"
      />
    </div>
  );
}

export function QrHint({ locale }: { locale?: string }) {
  const text =
    locale === "en"
      ? "Share this link or QR code with friends and on social media so as many people as possible gather at the appointed moment."
      : "Поделитесь этой ссылкой или QR-кодом с друзьями и в соцсетях, чтобы в назначенный момент вас собралось как можно больше.";

  return (
    <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-silver sm:text-sm">
      {text}
    </p>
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
