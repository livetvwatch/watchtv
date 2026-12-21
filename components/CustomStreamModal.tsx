"use client";

import React, { useState } from "react";
import { useApp } from "@/lib/context";
import { Channel } from "@/lib/types";
import { getProxyUrl } from "@/lib/proxy-url";
import { PlusCircle, Link, Play, X, ShieldCheck } from "lucide-react";

export function CustomStreamModal() {
  const { isCustomUrlOpen, setIsCustomUrlOpen, setCurrentChannel, t } = useApp();
  const [url, setUrl] = useState("");
  const [channelName, setChannelName] = useState("");
  const [useProxy, setUseProxy] = useState(true);

  if (!isCustomUrlOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const streamUrl = url.trim();
    const finalStreamUrl = useProxy
      ? getProxyUrl(streamUrl)
      : streamUrl;

    const customChannel: Channel = {
      id: "custom-" + Date.now(),
      name: channelName.trim() || "Custom Stream",
      nameBn: channelName.trim() || "কাস্টম স্ট্রিম",
      category: "all",
      logo: "",
      description: "User defined custom stream",
      descriptionBn: "ব্যবহারকারীর নিজস্ব স্ট্রিম",
      badge: "CUSTOM",
      themeColor: "#6366F1",
      defaultSourceId: "custom-src",
      tags: ["custom"],
      sources: [
        {
          id: "custom-src",
          name: useProxy ? "BDTV Proxy (Recommended)" : "Direct HLS",
          type: useProxy ? "proxy" : "hls",
          url: finalStreamUrl,
        },
        {
          id: "custom-direct",
          name: "Direct Stream",
          type: "hls",
          url: streamUrl,
        },
      ],
      epg: [
        {
          title: "কাস্টম লাইভ স্ট্রিম",
          titleEn: "Custom Live Broadcast",
          startTime: "00:00",
          endTime: "23:59",
          description: "সরাসরি ব্যবহারকারীর দেওয়া লিংক থেকে সম্প্রচার।",
          descriptionEn: "Streaming directly from the custom user URL.",
        },
      ],
    };

    setCurrentChannel(customChannel);
    setIsCustomUrlOpen(false);
    setUrl("");
    setChannelName("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel w-full max-w-md rounded-3xl border border-white/20 p-6 shadow-2xl shadow-black/40">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <PlusCircle className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-white">
              {t("Play Custom Stream URL", "কাস্টম স্ট্রিম চালান")}
            </h3>
          </div>
          <button
            onClick={() => setIsCustomUrlOpen(false)}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              {t("Stream URL (.m3u8)", "স্ট্রিম লিংক (.m3u8)")}
            </label>
            <div className="relative">
              <Link className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/live/playlist.m3u8"
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              {t("Channel Name (Optional)", "চ্যানেলের নাম (ঐচ্ছিক)")}
            </label>
            <input
              type="text"
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              placeholder={t("e.g. My Bangla Channel", "যেমন: মাই বাংলা চ্যানেল")}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.04] border border-white/10 cursor-pointer">
            <input
              type="checkbox"
              checked={useProxy}
              onChange={(e) => setUseProxy(e.target.checked)}
              className="rounded text-rose-600 focus:ring-0 accent-rose-500"
            />
            <div className="text-xs">
              <span className="font-semibold text-gray-200 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {t("Use BDTV CORS & Mixed-Content Proxy", "বিডিটিভি প্রক্সি ব্যবহার করুন")}
              </span>
              <p className="text-[11px] text-gray-400">
                {t(
                  "Recommended to bypass browser SSL & CORS restrictions",
                  "ব্রাউজারের বিধিনিষেধ এড়িয়ে নিরবচ্ছিন্ন চালানোর জন্য সুপারিশকৃত"
                )}
              </p>
            </div>
          </label>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsCustomUrlOpen(false)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold text-gray-300 bg-white/5 hover:bg-white/10 transition-colors"
            >
              {t("Cancel", "বাতিল")}
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 flex items-center justify-center gap-1.5 shadow-lg shadow-rose-950/50 transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{t("Tune In", "চালান")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

