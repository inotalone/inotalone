"use client";

import { Menu, Moon, Plus, Search, Sun, Volume2, VolumeX, X } from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSoundEnabled(soundManager.enabled);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  function toggleSound() {
    const next = !soundEnabled;
    soundManager.enabled = next;
    setSoundEnabled(next);
  }

  function handleRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = roomCode.trim().replace(/^#/, "");
    if (/^\d{4}$/.test(clean)) {
      setMobileMenuOpen(false);
      router.push(`/event/code/${clean}`);
    }
  }

  return (
    <header
      className="sticky top-0 z-40 border-b border-line text-fg transition-colors"
      style={{ backgroundColor: "#0F1115", color: "#FFFFFF" }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" onClick={() => setMobileMenuOpen(false)}>
            <Logo />
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            <div className="flex rounded-lg border border-line bg-card p-0.5" role="group" aria-label={t.language}>
              {(["ru", "en"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={locale === item}
                  onClick={() => setLocale(item)}
                  className={`min-h-9 min-w-9 rounded-md px-2.5 text-xs font-semibold transition ${
                    locale === item ? "bg-fill text-fill-fg shadow-sm" : "text-silver hover:text-fg"
                  }`}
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

          <div className="flex items-center gap-2 md:hidden">
            <Link
              href="/create"
              aria-label={t.create}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#6366F1] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#4F46E5]"
            >
              <Plus size={16} />
              <span>{locale === "en" ? "Create" : "Создать"}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.close : "Menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-fg transition hover:border-silver"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <div className="hidden md:flex md:items-center md:justify-between md:gap-3">
          <nav className="flex flex-wrap items-center gap-2">
            {links.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex min-h-10 items-center rounded-xl border px-4 text-sm font-medium transition ${
                    active
                      ? "border-fill bg-fill text-fill-fg shadow-sm"
                      : "border-line bg-card text-fg hover:border-silver"
                  }`}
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
                className="min-h-10 w-32 rounded-xl border border-line bg-card px-3 pr-8 font-mono text-sm text-fg transition-all placeholder:text-silver/60 focus:w-40"
              />
              <button type="submit" aria-label="Search code" className="absolute right-2.5 text-silver hover:text-fg">
                <Search size={15} />
              </button>
            </form>
            <Link href="/create" className={`${buttonPrimary} rounded-xl px-4 py-2 text-sm font-semibold`}>
              + {t.create}
            </Link>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="flex flex-col gap-3 border-t border-line/60 pt-3 md:hidden">
            <nav className="flex flex-col gap-2">
              {links.map((link) => {
                const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center rounded-xl border px-4 text-sm font-medium transition ${
                      active
                        ? "border-fill bg-fill text-fill-fg shadow-sm"
                        : "border-line bg-card text-fg hover:border-silver"
                    }`}
                  >
                    {t[link.key]}
                  </Link>
                );
              })}
            </nav>

            <form onSubmit={handleRoomSubmit} className="relative flex items-center">
              <input
                type="text"
                maxLength={4}
                placeholder={t.enterCodePlaceholder}
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="min-h-11 w-full rounded-xl border border-line bg-card px-4 pr-10 font-mono text-sm text-fg placeholder:text-silver/60"
              />
              <button type="submit" aria-label="Search code" className="absolute right-3 text-silver hover:text-fg">
                <Search size={16} />
              </button>
            </form>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex rounded-lg border border-line bg-card p-0.5" role="group" aria-label={t.language}>
                {(["ru", "en"] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={locale === item}
                    onClick={() => setLocale(item)}
                    className={`min-h-9 min-w-10 rounded-md px-3 text-xs font-semibold transition ${
                      locale === item ? "bg-fill text-fill-fg shadow-sm" : "text-silver hover:text-fg"
                    }`}
                  >
                    {item.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSound}
                  aria-label="Toggle sound"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-fg transition hover:border-silver"
                >
                  {mounted && !soundEnabled ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={mounted && theme === "dark" ? t.themeToLight : t.themeToDark}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-fg transition hover:border-silver"
                >
                  {mounted && theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
