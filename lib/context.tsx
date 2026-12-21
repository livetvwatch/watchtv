"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { Channel, CategoryId, EpgProgram, StreamSource } from "./types";
import { CHANNELS } from "./channels";

interface AppContextType {
  // Channel & Playback
  currentChannel: Channel;
  currentSource: StreamSource;
  setCurrentChannel: (channel: Channel, sourceId?: string) => void;
  setCurrentSourceId: (sourceId: string) => void;
  isPlaying: boolean;
  setIsPlaying: (val: boolean) => void;
  isMuted: boolean;
  setIsMuted: (val: boolean) => void;
  volume: number;
  setVolume: (val: number) => void;
  isCinemaMode: boolean;
  setIsCinemaMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  isRadioMode: boolean;
  setIsRadioMode: (val: boolean | ((prev: boolean) => boolean)) => void;

  // Language & Filter
  lang: "bn" | "en";
  setLang: (lang: "bn" | "en") => void;
  t: (en: string, bn: string) => string;
  selectedCategory: CategoryId;
  setSelectedCategory: (cat: CategoryId) => void;
  countryFilter: "ALL" | "BD" | "IN";
  setCountryFilter: (c: "ALL" | "BD" | "IN") => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Favorites & Recents
  favorites: string[];
  toggleFavorite: (channelId: string) => void;
  isFavorite: (channelId: string) => boolean;
  recentChannels: string[];
  liveEpgByChannel: Record<string, EpgProgram[]>;

  // Sleep Timer
  sleepTimerMinutes: number | null;
  setSleepTimer: (minutes: number | null) => void;

  // Multi-view (Quad view)
  isMultiView: boolean;
  setIsMultiView: (val: boolean) => void;
  multiViewChannels: Channel[];
  setMultiViewSlot: (index: number, channel: Channel) => void;
  multiViewAudioIndex: number;
  setMultiViewAudioIndex: (index: number) => void;

  // Modals & Panels
  isCustomUrlOpen: boolean;
  setIsCustomUrlOpen: (val: boolean) => void;
  isShortcutsOpen: boolean;
  setIsShortcutsOpen: (val: boolean) => void;
  isStatsOpen: boolean;
  setIsStatsOpen: (val: boolean | ((prev: boolean) => boolean)) => void;

  // Quick navigation
  nextChannel: () => void;
  prevChannel: () => void;
}

const DEFAULT_CHANNEL = CHANNELS.find((c) => c.id === "zeebangla") || CHANNELS[0];

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentChannel, setCurrentChannelState] = useState<Channel>(DEFAULT_CHANNEL);
  const [currentSourceId, setCurrentSourceIdState] = useState<string>(
    DEFAULT_CHANNEL.defaultSourceId || DEFAULT_CHANNEL.sources[0]?.id || "default"
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(1.0); // 100% Volume
  const [isCinemaMode, setIsCinemaMode] = useState<boolean>(false);
  const [isRadioMode, setIsRadioMode] = useState<boolean>(false);

  // Language
  const [lang, setLang] = useState<"bn" | "en">("en");
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [countryFilter, setCountryFilter] = useState<"ALL" | "BD" | "IN">("IN");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Favorites & Recents
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentChannels, setRecentChannels] = useState<string[]>([DEFAULT_CHANNEL.id]);
  const [liveEpgByChannel, setLiveEpgByChannel] = useState<Record<string, EpgProgram[]>>({});

  // Sleep Timer
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);

  // Multi-view
  const [isMultiView, setIsMultiView] = useState<boolean>(false);
  const [multiViewChannels, setMultiViewChannels] = useState<Channel[]>([
    DEFAULT_CHANNEL,
    CHANNELS.find((c) => c.id === "zeebangla") || CHANNELS[1] || DEFAULT_CHANNEL,
    CHANNELS.find((c) => c.id === "colorsbangla") || CHANNELS[2] || DEFAULT_CHANNEL,
    CHANNELS.find((c) => c.id === "tsports") || CHANNELS[3] || DEFAULT_CHANNEL,
  ]);
  const [multiViewAudioIndex, setMultiViewAudioIndex] = useState<number>(0);

  // Modals
  const [isCustomUrlOpen, setIsCustomUrlOpen] = useState<boolean>(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState<boolean>(false);
  const [isStatsOpen, setIsStatsOpen] = useState<boolean>(false);

  // Load persistence from localStorage and URL query on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedFavs = localStorage.getItem("bdtv_favorites");
        if (savedFavs) {
          const parsed: unknown = JSON.parse(savedFavs);
          if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) {
            setFavorites(parsed);
          }
        }

        const savedLang = localStorage.getItem("bdtv_lang");
        if (savedLang === "bn" || savedLang === "en") setLang(savedLang);

        const savedRecents = localStorage.getItem("bdtv_recents");
        if (savedRecents) {
          const parsed: unknown = JSON.parse(savedRecents);
          if (Array.isArray(parsed) && parsed.every((id) => typeof id === "string")) {
            setRecentChannels(parsed);
          }
        }

        // Allow direct deep-linking via ?channel= parameter
        const urlParams = new URLSearchParams(window.location.search);
        const channelParam = urlParams.get("channel");
        if (channelParam) {
          const matched = CHANNELS.find((c) => c.id === channelParam);
          if (matched) {
            setCurrentChannelState(matched);
            setCurrentSourceIdState(matched.defaultSourceId || matched.sources[0]?.id || "default");
          }
        }
      } catch {
        // Ignore localStorage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/epg")
      .then((response) => {
        if (!response.ok) throw new Error("EPG feed request failed");
        return response.json() as Promise<Record<string, EpgProgram[]>>;
      })
      .then((programs) => {
        if (!cancelled && programs && typeof programs === "object") {
          setLiveEpgByChannel(programs);
        }
      })
      .catch(() => {
        // Keep the bundled schedule when the public guide is unavailable.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save favorites
  const toggleFavorite = (channelId: string) => {
    setFavorites((prev) => {
      const updated = prev.includes(channelId)
        ? prev.filter((id) => id !== channelId)
        : [...prev, channelId];
      try {
        localStorage.setItem("bdtv_favorites", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const isFavorite = (channelId: string) => favorites.includes(channelId);

  // Select Channel - Always unmute and set 100% volume as requested
  const setCurrentChannel = (channel: Channel, sourceId?: string) => {
    setCurrentChannelState(channel);
    const chosenSource = sourceId || channel.defaultSourceId || channel.sources[0]?.id;
    setCurrentSourceIdState(chosenSource);
    setIsPlaying(true);
    setIsMuted(false);
    setVolume(1.0);

    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });

    // Update recents
    setRecentChannels((prev) => {
      const filtered = prev.filter((id) => id !== channel.id);
      const updated = [channel.id, ...filtered].slice(0, 8);
      try {
        localStorage.setItem("bdtv_recents", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const setCurrentSourceId = useCallback((sourceId: string) => {
    setCurrentSourceIdState(sourceId);
    setIsMuted(false);
    setVolume(1.0);
  }, []);

  // Find active source (memoized to keep stable reference)
  const currentSource = useMemo(
    () =>
      currentChannel.sources.find((s) => s.id === currentSourceId) ||
      currentChannel.sources[0],
    [currentChannel, currentSourceId]
  );

  // Helper translation (memoized so it does not trigger re-renders in children)
  const t = useCallback((en: string, bn: string) => (lang === "bn" ? bn : en), [lang]);

  // Change language with persistence
  const handleSetLang = (newLang: "bn" | "en") => {
    setLang(newLang);
    try {
      localStorage.setItem("bdtv_lang", newLang);
    } catch {}
  };

  // Sleep timer ticker
  useEffect(() => {
    if (!sleepTimerMinutes) return;

    const interval = setInterval(() => {
      setSleepTimerMinutes((prev) => {
        if (!prev || prev <= 1) {
          setIsPlaying(false);
          setIsMuted(true);
          return null;
        }
        return prev - 1;
      });
    }, 60000);

    return () => clearInterval(interval);
  }, [sleepTimerMinutes]);

  const setSleepTimer = (minutes: number | null) => {
    setSleepTimerMinutes(minutes);
  };

  // Multi-view slot setter
  const setMultiViewSlot = (index: number, channel: Channel) => {
    setMultiViewChannels((prev) => {
      const next = [...prev];
      next[index] = channel;
      return next;
    });
  };

  // Quick navigation
  const nextChannel = () => {
    const currentIndex = CHANNELS.findIndex((c) => c.id === currentChannel.id);
    const nextIndex = (currentIndex + 1) % CHANNELS.length;
    setCurrentChannel(CHANNELS[nextIndex]);
  };

  const prevChannel = () => {
    const currentIndex = CHANNELS.findIndex((c) => c.id === currentChannel.id);
    const prevIndex = (currentIndex - 1 + CHANNELS.length) % CHANNELS.length;
    setCurrentChannel(CHANNELS[prevIndex]);
  };

  return (
    <AppContext.Provider
      value={{
        currentChannel,
        currentSource,
        setCurrentChannel,
        setCurrentSourceId,
        isPlaying,
        setIsPlaying,
        isMuted,
        setIsMuted,
        volume,
        setVolume,
        isCinemaMode,
        setIsCinemaMode,
        isRadioMode,
        setIsRadioMode,
        lang,
        setLang: handleSetLang,
        t,
        selectedCategory,
        setSelectedCategory,
        countryFilter,
        setCountryFilter,
        searchQuery,
        setSearchQuery,
        favorites,
        toggleFavorite,
        isFavorite,
        recentChannels,
        liveEpgByChannel,
        sleepTimerMinutes,
        setSleepTimer,
        isMultiView,
        setIsMultiView,
        multiViewChannels,
        setMultiViewSlot,
        multiViewAudioIndex,
        setMultiViewAudioIndex,
        isCustomUrlOpen,
        setIsCustomUrlOpen,
        isShortcutsOpen,
        setIsShortcutsOpen,
        isStatsOpen,
        setIsStatsOpen,
        nextChannel,
        prevChannel,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
