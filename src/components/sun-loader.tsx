"use client";

export function SunLoader({ locale = "ru" }: { locale?: string }) {
  const petals = Array.from({ length: 12 }, (_, i) => i);

  return (
    <div className="flex min-h-[45vh] w-full flex-col items-center justify-center gap-4 py-12">
      <svg className="h-11 w-11 text-[#6366F1]" viewBox="0 0 24 24" fill="none">
        {petals.map((i) => (
          <line
            key={i}
            x1="12"
            y1="2.2"
            x2="12"
            y2="6.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            transform={`rotate(${i * 30} 12 12)`}
            className="animate-pulse"
            style={{
              animationDuration: "1.2s",
              animationDelay: `${i * 0.1}s`,
            }}
          />
        ))}
      </svg>

      <div className="flex items-center gap-1 text-sm font-medium tracking-wide text-silver">
        <span>{locale === "en" ? "Loading" : "Загрузка"}</span>
        <span className="inline-flex">
          <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
          <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
          <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
        </span>
      </div>
    </div>
  );
}
