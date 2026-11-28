"use client";

import React, { useMemo } from "react";
import { AppProvider, useApp } from "@/lib/context";
import { CHANNELS } from "@/lib/channels";
import { Channel } from "@/lib/types";
import { Navbar } from "@/components/Navbar";
import { VideoPlayer } from "@/components/VideoPlayer";
import { MultiViewPlayer } from "@/components/MultiViewPlayer";
import { CategoryPills } from "@/components/CategoryPills";
import { ChannelCard } from "@/components/ChannelCard";
import { EpgGuide } from "@/components/EpgGuide";
import { CustomStreamModal } from "@/components/CustomStreamModal";
import { ShortcutsModal } from "@/components/ShortcutsModal";
import { StatsModal } from "@/components/StatsModal";
import {
  Tv,
  Star,
  Share2,
  Clock,
  Sparkles,
  Flame,
  Radio,
  History,
  Grid,
  ChevronRight,
  ChevronLeft,
  Info,
} from "lucide-react";

function MainDashboard() {
  const {
    currentChannel,
    isMultiView,
    selectedCategory,
    countryFilter,
    setCountryFilter,
    searchQuery,
    favorites,
    isFavorite,
    toggleFavorite,
    recentChannels,
    setCurrentChannel,
    nextChannel,
    prevChannel,
    lang,
    t,
  } = useApp();

  // Filter channels based on country, search and category
  const filteredChannels = useMemo(() => {
    return CHANNELS.filter((ch) => {
      // Country filter
      const chCountry = ch.country || "BD";
      if (countryFilter !== "ALL" && chCountry !== countryFilter) {
        return false;
      }

      // Favorites filter
      if (selectedCategory === ("favorites" as any)) {
        if (!favorites.includes(ch.id)) return false;
      } else if (selectedCategory !== "all") {
        if (ch.category !== selectedCategory) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = ch.name.toLowerCase().includes(query);
        const matchNameBn = ch.nameBn.toLowerCase().includes(query);
        const matchTags = ch.tags.some((t) => t.toLowerCase().includes(query));
        const matchCategory = ch.category.toLowerCase().includes(query);
        const matchEpg = ch.epg.some(
          (e) =>
            e.title.toLowerCase().includes(query) ||
            e.titleEn.toLowerCase().includes(query)
        );
        return matchName || matchNameBn || matchTags || matchCategory || matchEpg;
      }

      return true;
    });
  }, [countryFilter, selectedCategory, searchQuery, favorites]);

  // Recently watched list
  const recentsList = useMemo(() => {
    return recentChannels
      .map((id) => CHANNELS.find((c) => c.id === id))
      .filter((c): c is Channel => Boolean(c));
  }, [recentChannels]);

  return (
    <div className="min-h-screen bg-[#090d16] text-gray-100 flex flex-col selection:bg-rose-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 space-y-8">
        {/* Main TV Screen Section */}
        <section className="relative">
          {isMultiView ? (
            <MultiViewPlayer />
          ) : (
            <div className="space-y-4">
              <VideoPlayer />

              {/* Active Channel Details & Quick Action Bar */}
              <div className="glass-panel rounded-2xl p-4 sm:p-5 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  {/* Channel Avatar */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg text-white shadow-lg shrink-0 border border-white/20 p-1 bg-black/40"
                    style={{ borderColor: currentChannel.themeColor }}
                  >
                    {currentChannel.logo ? (
                      <img
                        src={currentChannel.logo}
                        alt={currentChannel.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      currentChannel.name.slice(0, 3)
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-xl sm:text-2xl font-black text-white truncate">
                        {lang === "bn" ? currentChannel.nameBn : currentChannel.name}
                      </h1>
                      <span className="text-xs text-gray-400 hidden sm:inline">
                        ({lang === "bn" ? currentChannel.name : currentChannel.nameBn})
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30">
                        {currentChannel.category}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1 line-clamp-1">
                      {lang === "bn" ? currentChannel.descriptionBn : currentChannel.description}
                    </p>
                  </div>
                </div>

                {/* Right controls: Channel Surfing & Favorites */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  {/* Channel Surf Prev/Next */}
                  <div className="flex items-center bg-white/5 rounded-xl border border-white/10 p-0.5">
                    <button
                      onClick={prevChannel}
                      title={t("Previous channel (←)", "আগের চ্যানেল")}
                      className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono px-2 text-gray-400">CH</span>
                    <button
                      onClick={nextChannel}
                      title={t("Next channel (→)", "পরের চ্যানেল")}
                      className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Favorite Toggle */}
                  <button
                    onClick={() => toggleFavorite(currentChannel.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      isFavorite(currentChannel.id)
                        ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                        : "bg-white/5 hover:bg-white/10 text-gray-300 border-white/10"
                    }`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        isFavorite(currentChannel.id)
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-400"
                      }`}
                    />
                    <span>
                      {isFavorite(currentChannel.id)
                        ? t("Favorited", "প্রিয় তালিকাভুক্ত")
                        : t("Favorite", "প্রিয়")}
                    </span>
                  </button>
                </div>
              </div>

              {/* Electronic Program Guide (EPG) */}
              <EpgGuide />
            </div>
          )}
        </section>

        {/* Recently Watched Carousel (if any) */}
        {recentsList.length > 1 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-400">
              <History className="w-4 h-4 text-rose-500" />
              <span>{t("Recently Watched", "সম্প্রতি দেখা চ্যানেল")}</span>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
              {recentsList.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => setCurrentChannel(ch)}
                  className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                    ch.id === currentChannel.id
                      ? "bg-rose-600/20 text-rose-300 border-rose-500/40"
                      : "bg-white/5 hover:bg-white/10 text-gray-300 border-white/10"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>{lang === "bn" ? ch.nameBn : ch.name}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Channel Explorer & Directory */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                <span>
                  {countryFilter === "BD"
                    ? t("Bangladeshi TV Channels", "বাংলাদেশের টিভি চ্যানেল")
                    : countryFilter === "IN"
                    ? t("Indian TV Channels", "ভারতের টিভি চ্যানেল")
                    : t("Bangladesh & India TV Channels", "বাংলাদেশ ও ভারতের সকল টিভি চ্যানেল")}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  {filteredChannels.length} {t("Live", "লাইভ")}
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                {t(
                  "Watch 30+ free live channels from Bangladesh & India in HD",
                  "বাংলাদেশ ও ভারতের ৩০টিরও বেশি ফ্রি লাইভ টিভি চ্যানেল সরাসরি উপভোগ করুন"
                )}
              </p>
            </div>

            {/* Region / Country Selector Tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-white/5 border border-white/10 rounded-xl self-start sm:self-auto shrink-0">
              <button
                onClick={() => setCountryFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  countryFilter === "ALL"
                    ? "bg-rose-600 text-white shadow-md shadow-rose-950/40"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                🌎 {t("All", "সকল")}
              </button>
              <button
                onClick={() => setCountryFilter("BD")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  countryFilter === "BD"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/40"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <span>🇧🇩</span>
                <span>{t("Bangladesh", "বাংলাদেশ")}</span>
              </button>
              <button
                onClick={() => setCountryFilter("IN")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  countryFilter === "IN"
                    ? "bg-amber-600 text-white shadow-md shadow-amber-950/40"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <span>🇮🇳</span>
                <span>{t("India", "ভারত")}</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <CategoryPills />

          {/* Channels Grid */}
          {filteredChannels.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredChannels.map((channel) => (
                <ChannelCard
                  key={channel.id}
                  channel={channel}
                  onSelect={setCurrentChannel}
                />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="rounded-2xl glass-panel p-12 text-center border border-white/10">
              <Tv className="w-12 h-12 text-gray-500 mx-auto mb-3 opacity-60" />
              <h3 className="text-base font-bold text-gray-200">
                {t("No Channels Found", "কোনো চ্যানেল পাওয়া যায়নি")}
              </h3>
              <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                {t(
                  "Try searching for another name or category.",
                  "ভিন্ন কোনো নাম বা বিভাগ দিয়ে অনুসন্ধান করার চেষ্টা করুন।"
                )}
              </p>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="glass-panel border-t border-white/10 mt-16 py-8 px-4 lg:px-8 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-white">BD<span className="text-rose-500">TV</span> LIVE</span>
            <span>•</span>
            <span>{t("Made For People", "মানুষের জন্য নিবেদিত")}</span>
          </div>
          <p className="text-gray-400 text-[11px]">
            {t(
              "Free open live streams & official broadcasts. All trademarks belong to respective networks.",
              "সকল চ্যানেলের স্বত্ব নিজ নিজ সম্প্রচারকারী কর্তৃপক্ষের।"
            )}
          </p>
        </div>
      </footer>

      {/* Global Modals */}
      <CustomStreamModal />
      <ShortcutsModal />
      <StatsModal />
    </div>
  );
}

export default function Home() {
  return (
    <AppProvider>
      <MainDashboard />
    </AppProvider>
  );
}
