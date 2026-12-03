"use client";

import { Menu, Moon, Search, Sun, Volume2, VolumeX, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { useI18n } from "@/components/providers";
import { soundManager } from "@/lib/sound";
import { buttonPrimary } from "@/lib/ui";

const links = [
  { href: "/", key: "home" as const },
  { href: "/about", key: "about" as const },
  { href: "/terms", key: "rules" as const },
];

function GlobeBadgeIcon({ lang }: { lang: "ru" | "en" }) {
  return (
    <div className="relative inline-flex h-6 w-6 items-center justify-center text-white">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span className="absolute rounded bg-[#0F1115] px-0.5 text-[8px] font-black leading-none tracking-tighter text-[#38BDF8]">
        {lang.toUpperCase()}
      </span>
    </div>
  );
}
export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, locale, setLocale, theme, toggleTheme } = useI18n();
  const [roomCode, setRoomCode] = useState("");
  const [mounted, setMounted] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSoundEnabled(soundManager.enabled);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  function toggleSound() {
    const next = !soundEnabled;
    soundManager.enabled = next;
    setSoundEnabled(next);
  }

  function closeMobileSearch() {
    setMobileSearchOpen(false);
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  function handleRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = roomCode.trim().replace(/^#/, "");
    if (/^\d{4}$/.test(clean)) {
      setMobileMenuOpen(false);
      closeMobileSearch();
      router.push(`/event/code/${clean}`);
    }
  }

  return (
    <header
      className="sticky top-0 z-40 border-b border-line text-fg transition-colors"
      style={{ backgroundColor: "#0F1115", color: "#FFFFFF" }}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-3 py-3 sm:px-4">
        {/* Мобильная верхняя строка: равномерно в один ряд слева направо */}
        <div className="flex w-full items-center justify-between md:hidden">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              closeMobileSearch();
            }}
            aria-label={mobileMenuOpen ? t.close : "Menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-white transition hover:text-[#38BDF8]"
          >
            {mobileMenuOpen ? <X size={24} strokeWidth={2} /> : <Menu size={24} strokeWidth={2} />}
          </button>

          <Link
            href="/"
            onClick={() => {
              setMobileMenuOpen(false);
              closeMobileSearch();
            }}
            className="shrink-0 origin-center scale-[0.82] min-[390px]:scale-[0.92]"
          >
            <Logo />
          </Link>

          <button
            type="button"
            onClick={() => {
              if (mobileSearchOpen) {
                closeMobileSearch();
              } else {
                setMobileSearchOpen(true);
                setMobileMenuOpen(false);
              }
            }}
            aria-label="Search code"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center transition ${
              mobileSearchOpen ? "text-[#38BDF8]" : "text-white hover:text-[#38BDF8]"
            }`}
          >
            <Search size={20} strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={() => setLocale(locale === "ru" ? "en" : "ru")}
            aria-label={t.language}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center transition hover:opacity-85"
          >
            <GlobeBadgeIcon lang={locale} />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle sound"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-white transition hover:text-[#38BDF8]"
          >
            {mounted && !soundEnabled ? <VolumeX size={20} strokeWidth={2} /> : <Volume2 size={20} strokeWidth={2} />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={mounted && theme === "dark" ? t.themeToLight : t.themeToDark}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-white transition hover:text-[#38BDF8]"
          >
            {mounted && theme === "dark" ? <Sun size={20} strokeWidth={2} /> : <Moon size={20} strokeWidth={2} />}
          </button>
        </div>

        {/* Мобильная кнопка создания события */}
        <div className="md:hidden">
          <Link
            href="/create"
            className={`${buttonPrimary} w-full rounded-xl py-2.5 text-sm font-bold shadow-sm`}
          >
            + {t.create}
          </Link>
        </div>
        {/* Десктопная верхняя строка (md и шире) */}
        <div className="hidden md:flex md:items-center md:justify-between md:gap-3">
          <Link href="/">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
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
        </div>

        {/* Десктопная нижняя строка навигации */}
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
                inputMode="numeric"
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

        {/* Выпадающая строка поиска по коду на мобильных (16px шрифт без зума + кнопка внутри) */}
        {mobileSearchOpen ? (
          <form onSubmit={handleRoomSubmit} className="flex w-full items-center gap-2 border-t border-line/60 pt-3 md:hidden">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              placeholder={t.enterCodePlaceholder}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-card px-3.5 font-mono text-[16px] text-fg placeholder:text-silver/60"
            />
            <button
              type="submit"
              aria-label="Search code"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6366F1] text-white transition active:scale-95"
            >
              <Search size={18} />
            </button>
          </form>
        ) : null}

        {/* Выпадающее бургер-меню для мобильных устройств */}
        {mobileMenuOpen ? (
          <nav className="flex flex-col gap-2 border-t border-line/60 pt-3 md:hidden">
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
        ) : null}
      </div>
    </header>
  );
}
