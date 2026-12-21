"use client";

import React from "react";
import { useApp } from "@/lib/context";
import { CATEGORIES, CHANNELS } from "@/lib/channels";
import { CategoryId } from "@/lib/types";
import {
  Grid,
  Radio,
  Tv,
  Trophy,
  Sparkles,
  Music,
  Heart,
  TrendingUp,
  Compass,
  Film,
} from "lucide-react";

const ICON_MAP: Record<string, React.ReactNode> = {
  Grid: <Grid className="w-3.5 h-3.5" />,
  Radio: <Radio className="w-3.5 h-3.5" />,
  Tv: <Tv className="w-3.5 h-3.5" />,
  Trophy: <Trophy className="w-3.5 h-3.5" />,
  Sparkles: <Sparkles className="w-3.5 h-3.5" />,
  Music: <Music className="w-3.5 h-3.5" />,
  Heart: <Heart className="w-3.5 h-3.5" />,
  Film: <Film className="w-3.5 h-3.5" />,
  TrendingUp: <TrendingUp className="w-3.5 h-3.5" />,
  Compass: <Compass className="w-3.5 h-3.5" />,
};

export function CategoryPills() {
  const { selectedCategory, setSelectedCategory, countryFilter, lang } = useApp();

  const getCategoryCount = (catId: CategoryId) => {
    const list = CHANNELS.filter((c) => {
      const chCountry = c.country || "BD";
      if (countryFilter !== "ALL" && chCountry !== countryFilter) return false;
      return true;
    });
    if (catId === "all") return list.length;
    return list.filter((c) => c.category === catId).length;
  };

  return (
    <div className="w-full flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
      {/* Category Buttons */}
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const count = getCategoryCount(cat.id);

        return (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
              isSelected
                ? "bg-gradient-to-br from-rose-400/35 via-rose-500/20 to-white/[0.06] text-white border-rose-200/40 shadow-lg shadow-rose-950/30 ring-1 ring-white/10 scale-[1.02]"
                : "bg-white/[0.035] hover:bg-white/[0.09] text-gray-300 hover:text-white border-white/10 hover:border-white/20"
            }`}
          >
            <span className={isSelected ? "text-white" : "text-gray-400"}>
              {ICON_MAP[cat.icon] || <Tv className="w-3.5 h-3.5" />}
            </span>
            <span>{lang === "bn" ? cat.nameBn : cat.nameEn}</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                isSelected
                  ? "bg-white/20 text-white"
                  : "bg-white/5 text-gray-400 group-hover:text-gray-300"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
