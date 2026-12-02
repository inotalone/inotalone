"use client";

import { Moon, Search, Sun, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers";
import { buttonPrimary } from "@/lib/ui";
import { Logo } from "@/components/logo";
import { soundManager } from "@/lib/sound";

const links = [
  { href: "/", key: "home" as const },
  { href: "/about", key: "about" as const },
  { href: "/terms", key: "rules" as const },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale, setLocale, theme, toggleTheme } = useI18n();
  const [roomCode, setRoomCode] = useState("");
  const [mounted, setMounted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    setMounted(true);
    setSoundEnabled(soundManager.enabled);
  }, []);

  function toggleSound() {
    const next = !soundEnabled;
    soundManager.enabled = next;
    setSoundEnabled(next);
  }

  function handleRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = roomCode.trim().replace(/^#/, "");
    if (/^\d{4}$/.test(clean)) {
      router.push(`/event/code/${clean}`);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line text-fg transition-colors" style={{ backgroundColor: "#0F1115", color: "#FFFFFF" }}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <Link href="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-line p-0.5 bg-card" role="group" aria-label={t.language}>
              {(["ru", "en"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={locale === item}
                  onClick={() => setLocale(item)}
                  className={`min-h-9 min-w-9 rounded-md px-2.5 text-xs font-semibold transition ${locale === item ? "bg-fill text-fill-fg shadow-sm" : "text-silver hover:text-fg"}`}
                >
                  {item.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle sound"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-line bg-card text-fg transition hover:border-silver"
            >
              {mounted && !soundEnabled ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={mounted && theme === "dark" ? t.themeToLight : t.themeToDark}
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-line bg-card text-fg transition hover:border-silver"
            >
              {mounted && theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav className="flex flex-wrap items-center gap-2">
            {links.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-medium transition ${active ? "border-fill bg-fill text-fill-fg shadow-sm" : "border-line bg-card text-fg hover:border-silver"}`}
                >
                  {t[link.key]}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <form onSubmit={handleRoomSubmit} className="relative flex items-center">
              <input
                type="text"
                maxLength={4}
                placeholder={t.enterCodePlaceholder}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="min-h-10 w-32 rounded-xl border border-line bg-card px-3 pr-8 text-sm font-mono text-fg placeholder:text-silver/60 focus:w-40 transition-all"
              />
              <button type="submit" aria-label="Search code" className="absolute right-2.5 text-silver hover:text-fg">
                <Search size={15} />
              </button>
            </form>
            <Link href="/create" className={`${buttonPrimary} w-full sm:w-auto rounded-xl px-4 py-2 text-sm font-semibold`}>
              + {t.create}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
