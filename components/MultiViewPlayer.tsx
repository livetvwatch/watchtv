"use client";

import React, { useRef, useEffect } from "react";
import Hls from "hls.js";
import { useApp } from "@/lib/context";
import { CHANNELS } from "@/lib/channels";
import { Channel } from "@/lib/types";
import { Volume2, VolumeX, Maximize2, Tv, RefreshCw } from "lucide-react";

interface MiniPlayerProps {
  channel: Channel;
  slotIndex: number;
  isAudioActive: boolean;
  onActivateAudio: () => void;
  onSelectSlotChannel: (ch: Channel) => void;
  onMaximize: (ch: Channel) => void;
}

function MiniPlayer({
  channel,
  slotIndex,
  isAudioActive,
  onActivateAudio,
  onSelectSlotChannel,
  onMaximize,
}: MiniPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const { t } = useApp();

  const source = channel.sources[0];

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !source) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (source.type === "youtube") {
      return;
    }

    const streamUrl = source.url?.startsWith("/api/proxy")
      ? source.url
      : source.url
      ? `/api/proxy?url=${encodeURIComponent(source.url)}`
      : null;
    if (!streamUrl) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.muted = !isAudioActive;
        video.play().catch(() => {});
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      video.muted = !isAudioActive;
      video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel, source, isAudioActive]);

  // Sync mute state with isAudioActive
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isAudioActive;
    }
  }, [isAudioActive]);

  return (
    <div
      onClick={onActivateAudio}
      className={`relative rounded-xl overflow-hidden bg-black aspect-video border-2 transition-all cursor-pointer group shadow-xl ${
        isAudioActive
          ? "border-emerald-500 shadow-emerald-950/50 ring-2 ring-emerald-500/30"
          : "border-white/10 hover:border-white/30"
      }`}
    >
      {/* Video Content */}
      {source.type === "youtube" ? (
        <div className="w-full h-full relative pointer-events-none">
          <iframe
            src={
              source.channelId
                ? `https://www.youtube.com/embed/live_stream?channel=${source.channelId}&autoplay=1&mute=${isAudioActive ? 0 : 1}&controls=0&playsinline=1`
                : `https://www.youtube.com/embed/${
                    source.youtubeId || "GATXTJQvlNs"
                  }?autoplay=1&mute=${isAudioActive ? 0 : 1}&controls=0&playsinline=1`
            }
            title={channel.name}
            allow="autoplay"
            className="w-full h-full border-0 absolute inset-0"
          />
        </div>
      ) : (
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted={!isAudioActive}
          className="w-full h-full object-cover bg-black"
        />
      )}

      {/* Top Overlay Banner */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between z-10">
        <div className="flex items-center gap-1.5 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/10 text-xs">
          <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
          <span className="font-bold text-white text-[11px] truncate max-w-[120px]">
            {channel.name}
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1">
          {/* Maximize to solo player */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMaximize(channel);
            }}
            title={t("Maximize to solo player", "একক পর্দায় দেখুন")}
            className="p-1.5 rounded-md bg-black/70 hover:bg-black/90 text-gray-200 hover:text-white border border-white/10"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Overlay: Audio status & Channel switcher */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between z-10">
        {/* Audio badge */}
        <div
          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
            isAudioActive
              ? "bg-emerald-500 text-black shadow-md shadow-emerald-500/40"
              : "bg-black/70 text-gray-400"
          }`}
        >
          {isAudioActive ? (
            <>
              <Volume2 className="w-3 h-3" />
              <span>{t("AUDIO ON", "শব্দ চালু")}</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3 h-3" />
              <span>{t("MUTED", "নিঃশব্দ")}</span>
            </>
          )}
        </div>

        {/* Change Channel Select */}
        <div onClick={(e) => e.stopPropagation()}>
          <select
            value={channel.id}
            onChange={(e) => {
              const selected = CHANNELS.find((c) => c.id === e.target.value);
              if (selected) onSelectSlotChannel(selected);
            }}
            className="bg-black/80 text-white text-[10px] rounded px-1.5 py-0.5 border border-white/15 focus:outline-none"
          >
            {CHANNELS.map((ch) => (
              <option key={ch.id} value={ch.id} className="bg-gray-900">
                {ch.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export function MultiViewPlayer() {
  const {
    multiViewChannels,
    setMultiViewSlot,
    multiViewAudioIndex,
    setMultiViewAudioIndex,
    setCurrentChannel,
    setIsMultiView,
    t,
  } = useApp();

  const handleMaximize = (channel: Channel) => {
    setCurrentChannel(channel);
    setIsMultiView(false);
  };

  return (
    <div className="w-full rounded-2xl glass-panel p-4 border border-white/10 mb-6">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400">
            <Tv className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              {t("Quad-View Multi Screen", "মাল্টি-স্ক্রিন মোড (৪টি চ্যানেল একসাথে)")}
              <span className="text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">
                {t("Click any screen for audio", "শব্দের জন্য যেকোনো স্ক্রিনে চাপুন")}
              </span>
            </h3>
          </div>
        </div>

        <button
          onClick={() => setIsMultiView(false)}
          className="text-xs text-rose-400 hover:text-rose-300 font-semibold px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
        >
          {t("Exit Multi-View", "একক ভিউতে ফিরুন")}
        </button>
      </div>

      {/* 2x2 Responsive Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {multiViewChannels.map((channel, idx) => (
          <MiniPlayer
            key={`slot-${idx}-${channel.id}`}
            channel={channel}
            slotIndex={idx}
            isAudioActive={multiViewAudioIndex === idx}
            onActivateAudio={() => setMultiViewAudioIndex(idx)}
            onSelectSlotChannel={(ch) => setMultiViewSlot(idx, ch)}
            onMaximize={handleMaximize}
          />
        ))}
      </div>
    </div>
  );
}

