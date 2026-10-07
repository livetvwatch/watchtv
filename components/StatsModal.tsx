"use client";

import React from "react";
import { useApp } from "@/lib/context";
import { Activity, X, CheckCircle, Wifi, Cpu, Volume2, Shield } from "lucide-react";

export function StatsModal() {
  const { isStatsOpen, setIsStatsOpen, currentChannel, currentSource, volume, isMuted, isPlaying, t } =
    useApp();

  if (!isStatsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-lg bg-[#0f172a] rounded-2xl border border-white/15 p-6 shadow-2xl font-mono text-xs">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10 font-sans">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {t("Stream Diagnostic Stats", "স্ট্রিম কারিগরি তথ্য")}
              </h3>
              <p className="text-xs text-gray-400">
                {t("Real-time network and stream telemetry", "লাইভ স্ট্রিমিং মেটাডাটা ও নেটওয়ার্ক স্থিতি")}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsStatsOpen(false)}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Channel ID:</span>
              <span className="text-white font-bold">{currentChannel.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Channel Name:</span>
              <span className="text-emerald-400">{currentChannel.name} ({currentChannel.nameBn})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Category:</span>
              <span className="text-white uppercase">{currentChannel.category}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Active Source:</span>
              <span className="text-rose-400 font-bold">{currentSource.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Source Type:</span>
              <span className="text-amber-400 uppercase">{currentSource.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Resolution / Tier:</span>
              <span className="text-white">{currentSource.quality || "Adaptive HD (1080p/720p)"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Playback State:</span>
              <span className={isPlaying ? "text-emerald-400" : "text-rose-400"}>
                {isPlaying ? "PLAYING (LIVE)" : "PAUSED"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Audio Volume:</span>
              <span className="text-white">
                {isMuted ? "MUTED (0%)" : `${Math.round(volume * 100)}%`}
              </span>
            </div>
          </div>

          {currentSource.url && (
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/5">
              <span className="text-gray-400 block mb-1">Target Endpoint URL:</span>
              <p className="text-[11px] text-gray-300 break-all select-all bg-black/40 p-2 rounded-lg border border-white/5">
                {currentSource.url}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={() => setIsStatsOpen(false)}
          className="w-full mt-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors font-sans"
        >
          {t("Done", "ঠিক আছে")}
        </button>
      </div>
    </div>
  );
}

