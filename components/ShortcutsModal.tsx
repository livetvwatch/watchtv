"use client";

import React from "react";
import { useApp } from "@/lib/context";
import { Command, X, Keyboard } from "lucide-react";

export function ShortcutsModal() {
  const { isShortcutsOpen, setIsShortcutsOpen, t } = useApp();

  if (!isShortcutsOpen) return null;

  const shortcuts = [
    { key: "Space", descEn: "Play / Pause", descBn: "চালান / থামান" },
    { key: "F", descEn: "Toggle Fullscreen", descBn: "ফুলস্ক্রিন মোড" },
    { key: "M", descEn: "Mute / Unmute", descBn: "শব্দ বন্ধ / চালু" },
    { key: "C", descEn: "Toggle Cinema Mode", descBn: "সিনেমা মোড অন/অফ" },
    { key: "P", descEn: "Picture-in-Picture (PiP)", descBn: "পিকচার-ইন-পিকচার" },
    { key: "↑ / ↓", descEn: "Volume Up / Down", descBn: "ভলিউম বাড়ানো / কমানো" },
    { key: "← / →", descEn: "Previous / Next Channel", descBn: "পূর্ববর্তী / পরবর্তী চ্যানেল" },
    { key: "/", descEn: "Quick Focus Search Bar", descBn: "অনুসন্ধান বারে যান" },
    { key: "?", descEn: "Open This Shortcuts Cheat Sheet", descBn: "কীবোর্ড শর্টকাট সূচি" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-md bg-[#0f172a] rounded-2xl border border-white/15 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {t("Keyboard Hotkeys", "কীবোর্ড শর্টকাটসমূহ")}
              </h3>
              <p className="text-xs text-gray-400">
                {t("Fast TV navigation with keys", "দ্রুত চ্যানেল নিয়ন্ত্রণ করুন")}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsShortcutsOpen(false)}
            className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5"
            >
              <span className="text-xs text-gray-300">
                {t(s.descEn, s.descBn)}
              </span>
              <kbd className="px-2 py-1 rounded bg-white/10 border border-white/15 font-mono text-xs text-rose-400 font-bold shadow-sm">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <button
          onClick={() => setIsShortcutsOpen(false)}
          className="w-full mt-5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white transition-colors"
        >
          {t("Close", "বন্ধ করুন")}
        </button>
      </div>
    </div>
  );
}

