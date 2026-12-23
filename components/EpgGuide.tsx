"use client";

import React, { useState } from "react";
import { useApp } from "@/lib/context";
import { getChannelTimeZone, getClockParts, getCurrentEpgShow, useCurrentTime } from "@/lib/epg";
import { Calendar, Clock, ChevronDown, ChevronUp } from "lucide-react";

// Convert standard numbers to Bengali digits
function toBengaliDigits(str: string): string {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return str.replace(/[0-9]/g, (d) => bnDigits[parseInt(d, 10)]);
}

function formatTimeDigits(timeStr: string, lang: string): string {
  return lang === "bn" ? toBengaliDigits(timeStr) : timeStr;
}

function formatDurationWithSeconds(seconds: number, lang: string): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const formatted =
    h > 0
      ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
      : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return formatTimeDigits(formatted, lang);
}

export function EpgGuide() {
  const { currentChannel, liveEpgByChannel, lang, t } = useApp();
  const [isExpanded, setIsExpanded] = useState(false);
  const now = useCurrentTime(1000);
  const timeZone = getChannelTimeZone(currentChannel.country);

  const epgList = liveEpgByChannel[currentChannel.id] || currentChannel.epg || [];
  const hasLiveGuide = Boolean(liveEpgByChannel[currentChannel.id]);
  const { currentShow, upcomingShows, currentIndex } = getCurrentEpgShow(epgList, now, timeZone);

  // Real-time second calculations (only evaluated after client mount to prevent SSR prerender errors)
  let liveClockStr = "--:--:--";
  let elapsedStr = "--:--";
  let remainingStr = "--:--";
  let progressPercent = 0;

  if (now) {
    const clock = getClockParts(now, timeZone);
    liveClockStr = `${String(clock.hour).padStart(2, "0")}:${String(clock.minute).padStart(2, "0")}:${String(clock.second).padStart(2, "0")}`;

    if (currentShow) {
      if (currentShow.startAt && currentShow.endAt) {
        const startAt = Date.parse(currentShow.startAt);
        const endAt = Date.parse(currentShow.endAt);
        const totalSeconds = Math.max(1, Math.floor((endAt - startAt) / 1000));
        const elapsedSeconds = Math.max(0, Math.min(totalSeconds, Math.floor((now.getTime() - startAt) / 1000)));
        const remainingSeconds = totalSeconds - elapsedSeconds;
        progressPercent = (elapsedSeconds / totalSeconds) * 100;
        elapsedStr = formatDurationWithSeconds(elapsedSeconds, lang);
        remainingStr = formatDurationWithSeconds(remainingSeconds, lang);
      } else {
      const [startH, startM] = currentShow.startTime.split(":").map(Number);
      const [endH, endM] = currentShow.endTime.split(":").map(Number);
      const startMinutes = startH * 60 + startM;
      let endMinutes = endH * 60 + endM;
      let currentMinutes = clock.hour * 60 + clock.minute;
      if (endMinutes <= startMinutes) endMinutes += 24 * 60;
      if (currentMinutes < startMinutes && endMinutes > 24 * 60) currentMinutes += 24 * 60;

      const totalSeconds = Math.max(1, (endMinutes - startMinutes) * 60);
      const elapsedSeconds = Math.max(
        0,
        Math.min(totalSeconds, (currentMinutes - startMinutes) * 60 + clock.second)
      );
      const remainingSeconds = totalSeconds - elapsedSeconds;
      progressPercent = (elapsedSeconds / totalSeconds) * 100;
      elapsedStr = formatDurationWithSeconds(elapsedSeconds, lang);
      remainingStr = formatDurationWithSeconds(remainingSeconds, lang);
      }
    }
  }

  return (
    <div className="w-full glass-panel rounded-2xl p-5 border border-white/10 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              {t("TV Program Schedule (EPG)", "অনুষ্ঠান সূচি ও সময়সারণী")}
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                {currentChannel.name}
              </span>
            </h3>
            <p className="text-xs text-gray-400">
              {hasLiveGuide ? t("Live EPG", "লাইভ EPG") : t("Bundled schedule", "সংরক্ষিত সূচি")} · {timeZone === "Asia/Dhaka"
                ? t("Dhaka time", "ঢাকার সময়")
                : timeZone === "Asia/Kolkata"
                ? t("India time", "ভারতের সময়")
                : t("Local time", "স্থানীয় সময়")}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 hover:border-rose-500/50 transition-all cursor-pointer shadow-sm active:scale-95"
        >
          <span>{isExpanded ? t("Show Less", "সংক্ষিপ্ত সূচি") : t("Full Schedule", "সম্পূর্ণ সূচি")}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-rose-400" /> : <ChevronDown className="w-3.5 h-3.5 text-rose-400" />}
        </button>
      </div>

      {/* Currently Playing Card */}
      <div className="relative rounded-xl p-4 bg-gradient-to-r from-rose-950/40 via-red-950/20 to-transparent border border-rose-500/30 overflow-hidden mb-3">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className={`flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${currentShow ? "bg-rose-600 text-white" : "bg-white/10 text-gray-300"}`}>
                <span className={`w-1.5 h-1.5 rounded-full bg-current ${currentShow ? "animate-pulse" : ""}`} />
                {currentShow ? t("ON AIR NOW", "এখন চলছে") : t("NO LISTED PROGRAM", "এ সময়ের অনুষ্ঠান নেই")}
              </span>
              {currentShow && (
                <span className="text-xs text-gray-400 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3 text-rose-400" />
                  {formatTimeDigits(`${currentShow.startTime}:00`, lang)} - {formatTimeDigits(`${currentShow.endTime}:00`, lang)}
                </span>
              )}
            </div>
            <h4 className="text-base font-extrabold text-white">
              {currentShow
                ? lang === "bn" ? currentShow.title : currentShow.titleEn
                : t("No programme is listed for this time.", "এই সময়ের কোনো অনুষ্ঠান সূচিভুক্ত নেই।")}
            </h4>
            {currentShow && (currentShow.description || currentShow.descriptionEn) && (
              <p className="text-xs text-gray-300 mt-0.5">
                {lang === "bn" ? currentShow.description : currentShow.descriptionEn}
              </p>
            )}
          </div>
        </div>

        {/* Live Second-by-Second Real-Time Clock & Timeline Bar */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between text-xs text-gray-300 font-mono mb-2 gap-y-1.5">
            {/* Show Start Time with Seconds */}
            <div className="flex items-center gap-1 text-gray-400">
              <span className="text-[11px] text-gray-500 uppercase">{t("Start", "শুরু")}:</span>
              <span className="font-semibold text-gray-200">
                {currentShow ? formatTimeDigits(`${currentShow.startTime}:00`, lang) : "--:--"}
              </span>
            </div>

            {/* Real-time Current Clock, Elapsed Time, Remaining Time with Seconds */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold text-xs shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {t("Current Time:", "বর্তমান সময়:")}{" "}
                <span className="tracking-wider text-white font-mono">
                  {formatTimeDigits(liveClockStr, lang)}
                </span>
              </span>

              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold text-xs">
                {t("Elapsed:", "অতিক্রান্ত:")}{" "}
                <span className="text-amber-300 font-mono">{elapsedStr}</span>
              </span>

              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold text-xs">
                {t("Remaining:", "বাকি:")}{" "}
                <span className="text-blue-300 font-mono">{remainingStr}</span>
              </span>
            </div>

            {/* Show End Time with Seconds */}
            <div className="flex items-center gap-1 text-gray-400">
              <span className="text-[11px] text-gray-500 uppercase">{t("End", "সমাপ্তি")}:</span>
              <span className="font-semibold text-gray-200">
                {currentShow ? formatTimeDigits(`${currentShow.endTime}:00`, lang) : "--:--"}
              </span>
            </div>
          </div>

          {/* Smooth Dynamic Progress Bar */}
          {currentShow && <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-400 rounded-full transition-all duration-1000 ease-linear shadow-lg"
              style={{ width: `${progressPercent}%` }}
            />
          </div>}
        </div>
      </div>

      {/* Schedule Timeline: Collapsed (Next 3 shows) vs Expanded (Full 24h Day Schedule) */}
      <div className="space-y-3 transition-all duration-300">
        <div className="flex items-center justify-between px-1 pt-1">
          <h5 className="text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isExpanded ? "bg-rose-500 animate-pulse" : "bg-emerald-400"}`} />
            {isExpanded
              ? t("Full 24-Hour Broadcast Schedule", "সারাদিনের সম্পূর্ণ সময়সূচি (২৪ ঘণ্টা)")
              : t("Upcoming Shows Next", "পরবর্তী অনুষ্ঠানসমূহ (পরের ৩টি পর্ব)")}
          </h5>
          <span className="text-[11px] text-gray-400 font-mono">
            {isExpanded
              ? `${formatTimeDigits(String(epgList.length), lang)} ${t("Shows Today", "টি অনুষ্ঠান")}`
              : `${formatTimeDigits(String(Math.min(3, upcomingShows.length)), lang)} / ${formatTimeDigits(String(epgList.length), lang)} ${t("Shows", "টি অনুষ্ঠান")}`}
          </span>
        </div>

        {isExpanded ? (
          /* Full 24-Hour Schedule (All Shows in Chronological Order) */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
            {epgList.map((show, idx) => {
              const isCurrent = idx === currentIndex;
              const showStart = show.startTime.split(":").map(Number);
              const showStartMinutes = showStart[0] * 60 + showStart[1];
              const localClock = now ? getClockParts(now, timeZone) : null;
              const isPast = currentIndex >= 0
                ? idx < currentIndex
                : Boolean(localClock && showStartMinutes < localClock.hour * 60 + localClock.minute);
              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border transition-all ${
                    isCurrent
                      ? "bg-rose-950/40 border-rose-500/70 shadow-lg shadow-rose-950/40 ring-1 ring-rose-500/50"
                      : isPast
                      ? "bg-white/[0.02] border-white/5 opacity-60 hover:opacity-90"
                      : "bg-white/[0.04] hover:bg-white/[0.07] border-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 text-xs font-mono mb-1.5">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Clock className={`w-3 h-3 ${isCurrent ? "text-rose-400 animate-pulse" : "text-gray-500"}`} />
                      <span className={isCurrent ? "text-rose-300 font-bold" : ""}>
                        {formatTimeDigits(`${show.startTime}:00`, lang)} - {formatTimeDigits(`${show.endTime}:00`, lang)}
                      </span>
                    </div>
                    {isCurrent && (
                      <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider bg-rose-600 text-white px-1.5 py-0.5 rounded shadow-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        {t("LIVE NOW", "এখন চলছে")}
                      </span>
                    )}
                    {isPast && (
                      <span className="text-[10px] text-gray-500">
                        {t("Aired", "সম্পন্ন")}
                      </span>
                    )}
                  </div>
                  <h5 className={`text-xs font-bold ${isCurrent ? "text-white" : "text-gray-200"}`}>
                    {lang === "bn" ? show.title : show.titleEn}
                  </h5>
                  {show.description && (
                    <p className="text-[11px] text-gray-400 mt-0.5 line-clamp-1">
                      {lang === "bn" ? show.description : show.descriptionEn}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* Compact View: Next 3 Upcoming Shows + Button to Expand */
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {upcomingShows.slice(0, 3).map((show, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition-colors"
                >
                  <div className="flex items-center gap-1.5 text-xs text-gray-400 font-mono mb-1">
                    <Clock className="w-3 h-3 text-gray-500" />
                    <span>
                      {formatTimeDigits(`${show.startTime}:00`, lang)} - {formatTimeDigits(`${show.endTime}:00`, lang)}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-gray-200">
                    {lang === "bn" ? show.title : show.titleEn}
                  </h5>
                  {show.description && (
                    <p className="text-[11px] text-gray-400 mt-0.5 line-clamp-1">
                      {lang === "bn" ? show.description : show.descriptionEn}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {epgList.length > 3 && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setIsExpanded(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 transition-all cursor-pointer"
                >
                  <span>{t("View All Day Schedule", "সারাদিনের সব অনুষ্ঠান দেখতে সম্পূর্ণ সূচি খুলুন")}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-rose-400" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
