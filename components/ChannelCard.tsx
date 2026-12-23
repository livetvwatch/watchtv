"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Channel } from "@/lib/types";
import { useApp } from "@/lib/context";
import { Star, Play } from "lucide-react";

import { getChannelTimeZone, getCurrentEpgShow, useCurrentTime } from "@/lib/epg";

function getCountryBadge(country?: string): string {
  const code = country?.trim().toUpperCase();
  if (!code) return "🌐";
  const flag = /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...Array.from(code, (letter) => 127397 + letter.charCodeAt(0)))
    : "🌐";
  return `${flag} ${code}`;
}

interface ChannelCardProps {
  channel: Channel;
  onSelect: (channel: Channel) => void;
}

export function ChannelCard({ channel, onSelect }: ChannelCardProps) {
  const { currentChannel, liveEpgByChannel, isFavorite, toggleFavorite, lang, t } = useApp();
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const now = useCurrentTime(30000);
  const imgError = failedLogo === channel.logo;

  const isCurrent = currentChannel.id === channel.id;
  const epgList = liveEpgByChannel[channel.id] || channel.epg;
  const { currentShow } = getCurrentEpgShow(epgList, now, getChannelTimeZone(channel.country));

  return (
    <div
      onClick={() => onSelect(channel)}
      className={`channel-card group relative rounded-2xl p-3 sm:p-3.5 transition-colors duration-200 cursor-pointer flex flex-col justify-between border shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${
        isCurrent
          ? "bg-gradient-to-br from-rose-400/15 via-white/[0.07] to-white/[0.025] border-rose-300/60 ring-1 ring-rose-300/25"
          : "bg-gradient-to-br from-white/[0.075] via-white/[0.035] to-white/[0.018] hover:from-white/[0.12] hover:via-white/[0.055] border-white/10 hover:border-white/25"
      }`}
    >
      {/* Top Section: Prominent Big Logo Showcase Banner */}
      <div className="relative w-full h-32 sm:h-36 rounded-xl bg-gradient-to-b from-white/[0.07] via-black/40 to-black/70 border border-white/10 overflow-hidden flex items-center justify-center p-3 sm:p-4 mb-3 group-hover:border-white/20 transition-all">
        {/* Subtle Theme Radial Ambient Glow */}
        <div
          className="absolute inset-0 opacity-25 group-hover:opacity-45 transition-opacity duration-500 pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, ${channel.themeColor || "#e11d48"} 0%, transparent 70%)`,
          }}
        />

        {/* Top Badges Bar */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10 pointer-events-none">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Active Live Indicator or Now Playing Badge */}
            {isCurrent ? (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider shadow-md shadow-rose-500/50 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                {t("NOW PLAYING", "চলছে")}
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/90 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {t("LIVE", "লাইভ")}
              </span>
            )}

            {channel.badge && (
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-slate-950/85 text-gray-200 text-[10px] font-semibold border border-white/10">
                {channel.badge}
              </span>
            )}

            <span className="px-1.5 py-0.5 rounded-md bg-slate-950/85 text-gray-200 text-[10px] font-semibold border border-white/10">
              {getCountryBadge(channel.country)}
            </span>
          </div>

          {/* Favorite Star Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(channel.id);
            }}
            title={isFavorite(channel.id) ? "Remove from favorites" : "Add to favorites"}
            className="pointer-events-auto p-1.5 rounded-lg bg-slate-950/90 text-gray-400 hover:text-amber-400 hover:bg-black border border-white/10 transition-colors"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                isFavorite(channel.id) ? "fill-amber-400 text-amber-400" : "text-gray-400"
              }`}
            />
          </button>
        </div>

        {/* Big Crisp Channel Logo */}
        <div className="relative w-full h-full flex items-center justify-center pt-5 pb-2">
          {!imgError && channel.logo ? (
            <Image
              src={channel.logo}
              alt={channel.name}
              width={180}
              height={96}
              unoptimized={channel.logo.startsWith("http")}
              referrerPolicy="no-referrer"
              style={{ width: "auto", height: "auto" }}
              onError={() => setFailedLogo(channel.logo)}
              className="max-h-20 sm:max-h-24 max-w-[85%] w-auto h-auto object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] group-hover:scale-110 transition-transform duration-300 ease-out"
              loading="lazy"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-xl border border-white/20 group-hover:scale-105 transition-transform"
              style={{ backgroundColor: channel.themeColor || "#e11d48" }}
            >
              {channel.name.slice(0, 3)}
            </div>
          )}
        </div>

        {/* Hover Play Icon Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none">
          <div className="w-12 h-12 rounded-full bg-rose-600/90 text-white flex items-center justify-center shadow-lg shadow-rose-600/50 transform scale-75 group-hover:scale-100 transition-transform duration-300">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        </div>
      </div>

      {/* Channel Information Details */}
      <div className="px-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h4 className="font-bold text-sm sm:text-base text-white group-hover:text-rose-400 transition-colors truncate">
            {lang === "bn" ? channel.nameBn : channel.name}
          </h4>
          <span className="text-[10px] font-semibold text-gray-400 capitalize bg-white/5 px-2 py-0.5 rounded-full shrink-0 border border-white/10">
            {channel.category}
          </span>
        </div>

        <p className="text-xs text-gray-400 truncate mb-2.5">
          {lang === "bn" ? channel.name : channel.nameBn}
        </p>

        {/* Bottom EPG Show Info */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
          <div className="truncate flex-1 mr-2">
            <span className="text-gray-500 font-mono text-[10px] block">
              {currentShow?.startTime || t("No schedule now", "এখন অনুষ্ঠান সূচি নেই")} • {t("Program", "অনুষ্ঠান")}
            </span>
            <span className="text-gray-300 text-[11px] font-medium truncate block">
              {currentShow
                ? lang === "bn"
                  ? currentShow.title
                  : currentShow.titleEn
                : channel.badge || "Live TV"}
            </span>
          </div>

          <div className="w-6 h-6 rounded-full bg-white/5 group-hover:bg-rose-600 group-hover:text-white flex items-center justify-center text-gray-400 transition-all shrink-0">
            <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
          </div>
        </div>
      </div>
    </div>
  );
}

