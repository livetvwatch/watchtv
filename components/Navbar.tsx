"use client";

import React, { useRef, useEffect } from "react";
import { useApp } from "@/lib/context";
import {
  Tv,
  Search,
  Grid,
  Moon,
  Volume2,
  Sparkles,
  HelpCircle,
  PlusCircle,
  Star,
  Globe,
  Radio,
  Sliders,
} from "lucide-react";

export function Navbar() {
  const {
    lang,
    setLang,
    t,
    searchQuery,
    setSearchQuery,
    favorites,
    isMultiView,
    setIsMultiView,
    sleepTimerMinutes,
    setSleepTimer,
    setIsCustomUrlOpen,
    setIsShortcutsOpen,
    selectedCategory,
    setSelectedCategory,
  } = useApp();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Global hotkey '/' to focus search, '?' for shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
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
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/10 px-4 lg:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        {/* Brand Logo & Name */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 via-red-600 to-emerald-600 p-[1.5px] shadow-lg shadow-rose-950/40">
            <div className="w-full h-full bg-[#0d131f] rounded-[10px] flex items-center justify-center">
              <Tv className="w-5 h-5 text-rose-500" />
            </div>
            {/* Live Indicator Dot */}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-[#090d16]"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight text-white flex items-center">
                Watch<span className="text-rose-500">TV</span>
                <span className="ml-1 text-[10px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  LIVE
                </span>
              </span>
            </div>
            <p className="text-[11px] text-gray-400 hidden sm:block">
              {t("Free Live TV", "ফ্রি টিভি লাইভ")}
            </p>
          </div>
        </div>

        {/* Center Search Bar */}
        <div className="hidden min-w-0 max-w-md flex-1 md:block">
          <div className="relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-rose-400 transition-colors" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                "Search 34+ BD & Indian channels (Press '/' to search)...",
                "চ্যানেল বা অনুষ্ঠান খুঁজুন ('/' চাপুন)..."
              )}
              className="w-full bg-white/5 border border-white/10 rounded-full pl-10 pr-10 py-1.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-rose-500/50 focus:bg-white/[0.08] focus:ring-2 focus:ring-rose-500/20 transition-all"
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-white px-1.5 py-0.5 rounded-full hover:bg-white/10"
              >
                ✕
              </button>
            ) : (
              <kbd className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none hidden lg:inline-block border border-white/10 rounded px-1.5 text-[10px] text-gray-500 bg-white/5">
                /
              </kbd>
            )}
          </div>
        </div>

        {/* Action Controls & Utilities */}
        <div className="flex w-full min-w-0 items-center justify-between gap-1 sm:w-auto sm:justify-end sm:gap-2">
          {/* Favorites filter toggle */}
          <button
            onClick={() => {
              if (selectedCategory === ("favorites" as any)) {
                setSelectedCategory("all");
              } else {
                setSelectedCategory("favorites" as any);
              }
            }}
            title={t("Favorites", "প্রিয় চ্যানেল")}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              selectedCategory === ("favorites" as any)
                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                : "text-gray-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Star
              className={`w-4 h-4 ${
                selectedCategory === ("favorites" as any)
                  ? "fill-amber-400 text-amber-400"
                  : "text-gray-400"
              }`}
            />
            <span className="hidden md:inline">{t("Favorites", "প্রিয়")}</span>
            {favorites.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/30 text-amber-300 font-semibold">
                {favorites.length}
              </span>
            )}
          </button>

          {/* Multi-View Mode Switcher */}
          <button
            onClick={() => setIsMultiView(!isMultiView)}
            title={t("Toggle Quad-View Mosaic (4 Channels)", "মাল্টি-ভিউ মোড (৪টি চ্যানেল)")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isMultiView
                ? "bg-rose-600 text-white shadow-lg shadow-rose-900/50 border border-rose-500"
                : "bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10"
            }`}
          >
            <Grid className="w-4 h-4" />
            <span className="hidden md:inline">
              {isMultiView ? t("Solo View", "একক ভিউ") : t("Multi-View", "মাল্টি-ভিউ")}
            </span>
          </button>

          {/* Sleep Timer */}
          <div className="relative group">
            <button
              onClick={() => {
                if (!sleepTimerMinutes) setSleepTimer(30);
                else if (sleepTimerMinutes === 30) setSleepTimer(60);
                else if (sleepTimerMinutes === 60) setSleepTimer(120);
                else setSleepTimer(null);
              }}
              title={t("Sleep Timer (Auto stop)", "স্লিপ টাইমার")}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                sleepTimerMinutes
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Moon className="w-4 h-4" />
              {sleepTimerMinutes ? (
                <span className="font-mono text-[11px] font-bold text-indigo-300">
                  {sleepTimerMinutes}m
                </span>
              ) : (
                <span className="hidden lg:inline">{t("Sleep", "স্লিপ")}</span>
              )}
            </button>
          </div>

          {/* Custom Stream URL Dialog */}
          <button
            onClick={() => setIsCustomUrlOpen(true)}
            title={t("Open Custom Stream URL", "কাস্টম স্ট্রিম লিংক যোগ করুন")}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
          </button>

          {/* Keyboard Shortcuts Dialog */}
          <button
            onClick={() => setIsShortcutsOpen(true)}
            title={t("Keyboard Shortcuts (?)", "কীবোর্ড শর্টকাট (?)")}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors hidden sm:block"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Language Toggle */}
          <button
            onClick={() => setLang(lang === "bn" ? "en" : "bn")}
            title={t("Switch Language to Bengali", "Switch Language to English")}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold transition-all"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{lang === "bn" ? "EN" : "বাংলা"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Search Input */}
      <div className="mt-3 md:hidden">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("Search channels...", "চ্যানেল খুঁজুন...")}
            className="w-full bg-white/5 border border-white/10 rounded-full pl-9 pr-8 py-1.5 text-xs text-gray-100 placeholder-gray-500 focus:outline-none focus:border-rose-500/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
