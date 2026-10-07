import { useState, useEffect } from "react";
import { EpgProgram } from "./types";

/**
 * Hook that returns current time without evaluating new Date() during SSR/prerender.
 * Only components using this hook will re-render, keeping VideoPlayer isolated.
 */
export function useCurrentTime(intervalMs = 1000): Date | null {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    setTime(new Date());
    const timer = setInterval(() => {
      setTime(new Date());
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return time;
}
export function getCurrentEpgShow(epgList: EpgProgram[], now?: Date | null): {
  currentShow: EpgProgram;
  upcomingShows: EpgProgram[];
  currentIndex: number;
} {
  if (!epgList || epgList.length === 0) {
    const fallback: EpgProgram = {
      title: "লাইভ সম্প্রচার",
      titleEn: "Live Broadcast",
      startTime: "00:00",
      endTime: "23:59",
      description: "চ্যানেলটির সরাসরি অনুষ্ঠান চলছে।",
      descriptionEn: "Live ongoing broadcast.",
    };
    return { currentShow: fallback, upcomingShows: [], currentIndex: 0 };
  }

  // During SSR / prerendering or before client mount, default to first program safely
  if (!now) {
    return {
      currentShow: epgList[0],
      upcomingShows: epgList.slice(1),
      currentIndex: 0,
    };
  }

  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Find the program whose broadcast window covers the current time
  let foundIndex = -1;
  for (let i = 0; i < epgList.length; i++) {
    const show = epgList[i];
    const [startH, startM] = show.startTime.split(":").map(Number);
    let [endH, endM] = show.endTime.split(":").map(Number);

    let startTotal = startH * 60 + startM;
    let endTotal = endH * 60 + endM;
    if (endTotal <= startTotal) {
      endTotal += 24 * 60; // Show crosses midnight (e.g. 23:30 to 00:30)
    }

    let checkMinutes = currentMinutes;
    if (checkMinutes < startTotal && endTotal > 24 * 60) {
      checkMinutes += 24 * 60;
    }

    if (checkMinutes >= startTotal && checkMinutes < endTotal) {
      foundIndex = i;
      break;
    }
  }

  // If there's an unlisted gap, pick the most recent started show or next show
  if (foundIndex === -1) {
    for (let i = 0; i < epgList.length; i++) {
      const show = epgList[i];
      const [startH, startM] = show.startTime.split(":").map(Number);
      const startTotal = startH * 60 + startM;
      if (startTotal > currentMinutes) {
        foundIndex = Math.max(0, i - 1);
        break;
      }
    }
  }

  if (foundIndex === -1) {
    foundIndex = epgList.length - 1;
  }

  const currentShow = epgList[foundIndex];
  const upcomingShows = [
    ...epgList.slice(foundIndex + 1),
    ...epgList.slice(0, foundIndex),
  ];

  return { currentShow, upcomingShows, currentIndex: foundIndex };
}

