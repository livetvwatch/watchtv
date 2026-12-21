import { useState, useEffect } from "react";
import { EpgProgram } from "./types";

/**
 * Hook that returns current time without evaluating new Date() during SSR/prerender.
 * Only components using this hook will re-render, keeping VideoPlayer isolated.
 */
export function useCurrentTime(intervalMs = 1000): Date | null {
  const [time, setTime] = useState<Date | null>(null);

  useEffect(() => {
    const initialUpdate = setTimeout(() => setTime(new Date()), 0);
    const timer = setInterval(() => {
      setTime(new Date());
    }, intervalMs);
    return () => {
      clearTimeout(initialUpdate);
      clearInterval(timer);
    };
  }, [intervalMs]);

  return time;
}

export function getChannelTimeZone(country?: "BD" | "IN"): string | undefined {
  if (country === "BD") return "Asia/Dhaka";
  if (country === "IN") return "Asia/Kolkata";
  return undefined;
}

export function getClockParts(now: Date, timeZone?: string) {
  if (!timeZone) {
    return {
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: now.getSeconds(),
    };
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const value = (type: "hour" | "minute" | "second") =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return { hour: value("hour"), minute: value("minute"), second: value("second") };
}

function parseMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

export function getCurrentEpgShow(
  epgList: EpgProgram[],
  now?: Date | null,
  timeZone?: string
): {
  currentShow: EpgProgram | null;
  upcomingShows: EpgProgram[];
  currentIndex: number;
} {
  const schedule = epgList
    .map((show, index) => ({
      show,
      index,
      start: parseMinutes(show.startTime),
      end: parseMinutes(show.endTime),
      startAt: show.startAt ? Date.parse(show.startAt) : null,
      endAt: show.endAt ? Date.parse(show.endAt) : null,
    }))
    .filter((item) =>
      (item.start !== null && item.end !== null) ||
      (item.startAt !== null && item.endAt !== null && Number.isFinite(item.startAt) && Number.isFinite(item.endAt))
    );

  if (!now || schedule.length === 0) {
    return {
      currentShow: null,
      upcomingShows: [...schedule]
        .sort((a, b) => (a.startAt ?? a.start ?? 0) - (b.startAt ?? b.start ?? 0))
        .map((item) => item.show),
      currentIndex: -1,
    };
  }

  const clock = getClockParts(now, timeZone);
  const currentMinutes = clock.hour * 60 + clock.minute;
  let active: (typeof schedule)[number] | undefined;

  for (const item of schedule) {
    if (item.startAt !== null && item.endAt !== null) {
      if (now.getTime() >= item.startAt && now.getTime() < item.endAt) {
        active = item;
        break;
      }
      continue;
    }
    if (item.start === null || item.end === null) continue;

    const end = item.end <= item.start ? item.end + 24 * 60 : item.end;
    const checkMinutes = currentMinutes < item.start && end > 24 * 60
      ? currentMinutes + 24 * 60
      : currentMinutes;
    if (checkMinutes >= item.start && checkMinutes < end) {
      active = item;
      break;
    }
  }

  const upcoming = schedule
    .filter((item) => item !== active && (item.startAt === null || item.startAt > now.getTime()))
    .map((item) => ({
      item,
      delta: item.startAt !== null
        ? item.startAt - now.getTime()
        : ((item.start ?? currentMinutes) - currentMinutes + 24 * 60) % (24 * 60),
    }))
    .sort((a, b) => a.delta - b.delta)
    .map(({ item }) => item.show);

  return {
    currentShow: active?.show ?? null,
    upcomingShows: upcoming,
    currentIndex: active?.index ?? -1,
  };
}

