"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "@/lib/context";
import { CHANNELS } from "@/lib/channels";
import { useCurrentTime } from "@/lib/epg";
import {
  Tv,
  Grid,
  Moon,
  HelpCircle,
  PlusCircle,
  Star,
  Globe,
  Shuffle,
  Activity,
  Volume2,
  VolumeX,
  Clock,
  Compass,
  Radio,
  Menu,
  X,
} from "lucide-react";

export function Navbar() {
  const {
    lang,
    setLang,
    t,
    favorites,
    currentChannel,
    setCurrentChannel,
    countryFilter,
    isMuted,
    setIsMuted,
    isMultiView,
    setIsMultiView,
    sleepTimerMinutes,
    setSleepTimer,
    setIsCustomUrlOpen,
    setIsShortcutsOpen,
    setIsStatsOpen,
    selectedCategory,
    setSelectedCategory,
  } = useApp();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const now = useCurrentTime(15000);

  const timeLabel = now
    ? now.toLocaleTimeString(lang === "bn" ? "bn-BD" : "en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : "--:--";

  const handleShuffleChannel = () => {
    const pool = CHANNELS.filter((ch) => {
      if (ch.id === currentChannel.id) return false;
      const chCountry = ch.country || "BD";
      return countryFilter === "ALL" || chCountry === countryFilter;
    });
    if (pool.length === 0) return;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setCurrentChannel(next);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleFavorites = () => {
    setSelectedCategory(selectedCategory === "favorites" ? "all" : "favorites");
    scrollToSection("channels");
  };

  const toggleSleepTimer = () => {
    if (!sleepTimerMinutes) setSleepTimer(30);
    else if (sleepTimerMinutes === 30) setSleepTimer(60);
    else if (sleepTimerMinutes === 60) setSleepTimer(120);
    else setSleepTimer(null);
  };

  // Global hotkey '/' to focus search, '?' for shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        document.getElementById("channel-search")?.focus();
      } else if (
        e.key === "?" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        setIsShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setIsShortcutsOpen]);

  return (
    <header className="relative z-40 w-full px-4 lg:px-8 pt-4 pb-1">
      <div className="relative max-w-7xl mx-auto glass-panel rounded-2xl lg:rounded-3xl border border-white/20 px-4 lg:px-5 py-3 shadow-[0_20px_55px_rgba(7,11,28,0.34)] overflow-hidden">
        {/* Specular liquid glass edge highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-8 right-8 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-65"
        />

        {/* Top Row: Brand and Actions */}
        <div className="flex items-center justify-between gap-3">
          {/* Brand Logo & Name */}
          <button
            type="button"
            onClick={() => scrollToSection("player")}
            className="flex shrink-0 items-center gap-3 text-left group cursor-pointer"
          >
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-rose-400 via-rose-600 to-indigo-500 p-[1.5px] shadow-lg shadow-rose-950/35 transition-transform duration-200 group-hover:scale-105">
              <div className="w-full h-full bg-[#121a35]/90 backdrop-blur-md rounded-[10px] flex items-center justify-center">
                <Tv className="w-5 h-5 text-rose-400" />
              </div>
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border-2 border-[#121a35]"></span>
              </span>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl tracking-tight text-white">
                  Watch<span className="text-rose-400">TV</span>
                </span>
                <span className="text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-300/30">
                  LIVE
                </span>
              </div>
              <p className="text-[11px] text-gray-300/80 hidden sm:block">
                {t(`${CHANNELS.length} Live Channels`, `${CHANNELS.length}টি লাইভ চ্যানেল`)}
              </p>
            </div>
          </button>

          {/* Right Action Controls */}
          <div className="hidden items-center gap-1.5 sm:gap-2 md:flex">
            {/* Random / Surprise Channel */}
            <button
              type="button"
              onClick={handleShuffleChannel}
              title={t("Surprise me (Random Channel)", "যেকোনো একটি চ্যানেল চালান")}
              className="glass-control flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-gray-100 hover:text-white transition-all cursor-pointer active:scale-95"
            >
              <Shuffle className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden xl:inline">{t("Surprise", "র‍্যান্ডম")}</span>
            </button>

            {/* Favorites Filter */}
            <button
              type="button"
              onClick={toggleFavorites}
              title={t("Favorites", "প্রিয় চ্যানেল")}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                selectedCategory === "favorites"
                  ? "bg-amber-400/25 text-amber-100 border-amber-300/45 shadow-inner shadow-white/15"
                  : "glass-control text-gray-100 hover:text-white"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  selectedCategory === "favorites" ? "fill-amber-300 text-amber-300" : "text-amber-300/90"
                }`}
              />
              <span className="hidden lg:inline">{t("Favorites", "প্রিয়")}</span>
              {favorites.length > 0 && (
                <span className="px-1.5 rounded-full text-[10px] bg-amber-400/30 text-amber-100 font-bold">
                  {favorites.length}
                </span>
              )}
            </button>

            {/* Multi-View Switcher */}
            <button
              type="button"
              onClick={() => setIsMultiView(!isMultiView)}
              title={t("Toggle Quad-View Mosaic (4 Channels)", "মাল্টি-ভিউ মোড (৪টি চ্যানেল)")}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                isMultiView
                  ? "bg-gradient-to-br from-rose-400/80 to-rose-600/80 text-white border-rose-200/50 shadow-lg shadow-rose-900/40"
                  : "glass-control text-gray-100 hover:text-white"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {isMultiView ? t("Solo", "একক ভিউ") : t("Multi-View", "মাল্টি-ভিউ")}
              </span>
            </button>

            {/* Utility Capsule */}
            <div className="glass-surface hidden sm:flex items-center gap-0.5 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={toggleSleepTimer}
                title={t("Sleep Timer (Auto stop)", "স্লিপ টাইমার")}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                  sleepTimerMinutes
                    ? "bg-indigo-400/30 text-indigo-100 font-bold"
                    : "text-gray-200 hover:text-white hover:bg-white/10"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                {sleepTimerMinutes && <span className="font-mono text-[10px]">{sleepTimerMinutes}m</span>}
              </button>

              <button
                type="button"
                onClick={() => setIsStatsOpen(true)}
                title={t("Stream Info & Stats", "স্ট্রিম তথ্য ও স্ট্যাটস")}
                className="p-1.5 text-gray-200 hover:text-emerald-300 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsCustomUrlOpen(true)}
                title={t("Open Custom Stream URL", "কাস্টম স্ট্রিম লিংক যোগ করুন")}
                className="p-1.5 text-gray-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsShortcutsOpen(true)}
                title={t("Keyboard Shortcuts (?)", "কীবোর্ড শর্টকাট (?)")}
                className="p-1.5 text-gray-200 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              title={t("Switch Language to Bengali", "Switch Language to English")}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-400/20 hover:bg-emerald-400/30 text-emerald-100 border border-emerald-300/35 text-xs font-bold transition-all cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-300" />
              <span>{lang === "bn" ? "EN" : "বাংলা"}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() => setLang(lang === "bn" ? "en" : "bn")}
              title={t("Switch Language to Bengali", "Switch Language to English")}
              className="glass-control flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-emerald-100 transition-colors"
            >
              <Globe className="h-4 w-4 text-emerald-300" />
              <span>{lang === "bn" ? "EN" : "বাংলা"}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-label={isMobileMenuOpen ? t("Close menu", "মেনু বন্ধ করুন") : t("Open menu", "মেনু খুলুন")}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-actions"
              className="glass-control flex h-10 w-10 items-center justify-center rounded-xl text-white transition-colors"
            >
              {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div
          id="mobile-nav-actions"
          className={`${isMobileMenuOpen ? "grid" : "hidden"} mt-3 grid-cols-2 gap-2 border-t border-white/10 pt-3 md:hidden`}
        >
          <p className="col-span-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">
            {t("Quick actions", "দ্রুত অপশন")}
          </p>
          <button
            type="button"
            onClick={() => {
              handleShuffleChannel();
              setIsMobileMenuOpen(false);
            }}
            className="glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <Shuffle className="h-4 w-4 shrink-0 text-sky-300" />
            {t("Random channel", "যেকোনো চ্যানেল")}
          </button>
          <button
            type="button"
            onClick={() => {
              toggleFavorites();
              setIsMobileMenuOpen(false);
            }}
            className={`glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold ${
              selectedCategory === "favorites" ? "text-amber-200" : "text-white/90"
            }`}
          >
            <Star className="h-4 w-4 shrink-0 text-amber-300" />
            {t("Favorites", "প্রিয় চ্যানেল")}
            {favorites.length > 0 && <span className="ml-auto text-[10px]">{favorites.length}</span>}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMultiView(!isMultiView);
              setIsMobileMenuOpen(false);
            }}
            className="glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <Grid className="h-4 w-4 shrink-0 text-rose-300" />
            {isMultiView ? t("Solo view", "একক ভিউ") : t("Multi-view", "মাল্টি-ভিউ")}
          </button>
          <button
            type="button"
            onClick={() => {
              toggleSleepTimer();
              setIsMobileMenuOpen(false);
            }}
            className="glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <Moon className="h-4 w-4 shrink-0 text-indigo-300" />
            {sleepTimerMinutes
              ? t(`Sleep timer · ${sleepTimerMinutes}m`, `স্লিপ টাইমার · ${sleepTimerMinutes}মি`)
              : t("Sleep timer", "স্লিপ টাইমার")}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsStatsOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <Activity className="h-4 w-4 shrink-0 text-emerald-300" />
            {t("Stream stats", "স্ট্রিমের তথ্য")}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCustomUrlOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="glass-control flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <PlusCircle className="h-4 w-4 shrink-0 text-sky-300" />
            {t("Custom stream", "কাস্টম স্ট্রিম")}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsShortcutsOpen(true);
              setIsMobileMenuOpen(false);
            }}
            className="glass-control col-span-2 flex min-h-11 items-center gap-2 rounded-xl px-3 text-left text-xs font-semibold text-white/90"
          >
            <HelpCircle className="h-4 w-4 shrink-0 text-white/70" />
            {t("Keyboard shortcuts", "কীবোর্ড শর্টকাট")}
          </button>
        </div>

        {/* Bottom Slim Status Strip */}
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5 text-xs sm:mt-3">
          {/* Now Playing Indicator + Quick Mute */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => scrollToSection("player")}
              className="flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 transition-colors hover:bg-white/[0.15]"
            >
              <Radio className="w-3.5 h-3.5 text-rose-400 shrink-0 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200 hidden sm:inline shrink-0">
                {t("On Air", "চলছে")}
              </span>
              <span className="max-w-[120px] truncate font-semibold text-white sm:max-w-[260px]">
                {lang === "bn" ? currentChannel.nameBn : currentChannel.name}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              title={isMuted ? t("Unmute (M)", "সাউন্ড চালু করুন") : t("Mute (M)", "মিউট করুন")}
              className={`hidden rounded-full border p-1.5 transition-colors md:flex ${
                isMuted
                  ? "bg-rose-500/25 border-rose-300/40 text-rose-200"
                  : "bg-white/[0.07] hover:bg-white/[0.15] border-white/15 text-gray-200"
              }`}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Right: Live Clock & Quick Jump to Channels */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.07] border border-white/15 text-gray-200 font-mono text-[11px]">
              <Clock className="w-3 h-3 text-sky-300" />
              {timeLabel}
            </span>

            <button
              type="button"
              onClick={() => scrollToSection("channels")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-gray-100 transition-colors hover:bg-white/[0.16]"
            >
              <Compass className="w-3.5 h-3.5 text-amber-300" />
              <span className="sm:hidden">{t("Channels", "চ্যানেল")}</span>
              <span className="hidden sm:inline">{t("Browse Channels", "সব চ্যানেল দেখুন")}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
