"use client";

import { useEffect, useState } from "react";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import { Download, X } from "lucide-react";
import { useApp } from "@/lib/context";

const LATEST_RELEASE_URL =
  "https://api.github.com/repos/livetvwatch/watchtv/releases/latest";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;

interface GithubRelease {
  tag_name: string;
  html_url: string;
  assets: Array<{
    name: string;
    browser_download_url: string;
  }>;
}

interface AvailableUpdate {
  version: string;
  downloadUrl: string;
}

function parseVersion(value: string): number[] | null {
  const match = value.match(/(?:^|[^\d])(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:$|[^\d])/);
  return match ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)] : null;
}

function isNewerVersion(latest: number[], current: number[]) {
  for (let index = 0; index < Math.max(latest.length, current.length); index += 1) {
    const latestPart = latest[index] ?? 0;
    const currentPart = current[index] ?? 0;
    if (latestPart !== currentPart) return latestPart > currentPart;
  }
  return false;
}

export function AndroidUpdateNotice() {
  const { lang } = useApp();
  const [update, setUpdate] = useState<AvailableUpdate | null>(null);
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;

    const lastCheckedAt = Number(localStorage.getItem("watchtv-android-update-check"));
    if (lastCheckedAt && Date.now() - lastCheckedAt < CHECK_INTERVAL_MS) return;

    let isActive = true;

    const checkForUpdate = async () => {
      try {
        const [installedVersionName, response] = await Promise.all([
          App.getInfo().then((appInfo) => appInfo.version).catch(() => "1.0.0"),
          fetch(LATEST_RELEASE_URL, {
            headers: { Accept: "application/vnd.github+json" },
            cache: "no-store",
          }),
        ]);
        if (!response.ok) return;

        const release = (await response.json()) as GithubRelease;
        const latestVersion = parseVersion(release.tag_name);
        const installedVersion = parseVersion(installedVersionName);
        const apk = release.assets.find((asset) => asset.name.toLowerCase().endsWith(".apk"));

        if (
          isActive &&
          latestVersion &&
          installedVersion &&
          apk &&
          isNewerVersion(latestVersion, installedVersion)
        ) {
          setUpdate({ version: release.tag_name, downloadUrl: apk.browser_download_url });
        }
      } catch {
        // Update checks are best-effort and should not interrupt channel playback.
      } finally {
        localStorage.setItem("watchtv-android-update-check", String(Date.now()));
      }
    };

    void checkForUpdate();
    return () => {
      isActive = false;
    };
  }, []);

  if (!update) return null;

  const isBangla = lang === "bn";

  return (
    <aside
      aria-live="polite"
      className="fixed inset-x-3 bottom-3 z-[100] mx-auto flex max-w-lg items-center gap-3 rounded-2xl border border-white/20 bg-slate-950/95 p-4 text-white shadow-2xl shadow-black/50 backdrop-blur-xl sm:bottom-5"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
        <Download className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {isBangla ? "WatchTV আপডেট এসেছে" : "WatchTV update available"}
        </p>
        <p className="text-sm text-white/65">
          {isBangla ? `নতুন সংস্করণ ${update.version}` : `Version ${update.version} is ready`}
        </p>
      </div>
      <button
        type="button"
        disabled={isOpening}
        onClick={async () => {
          setIsOpening(true);
          try {
            await Browser.open({ url: update.downloadUrl });
          } catch {
            // Older installed APKs may not include the Browser native plugin yet.
            window.location.assign(update.downloadUrl);
          } finally {
            setIsOpening(false);
          }
        }}
        className="shrink-0 rounded-xl bg-rose-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60"
      >
        {isOpening
          ? isBangla ? "খুলছে…" : "Opening…"
          : isBangla ? "আপডেট" : "Update"}
      </button>
      <button
        type="button"
        aria-label={isBangla ? "আপডেট বার্তা বন্ধ করুন" : "Dismiss update notice"}
        onClick={() => setUpdate(null)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </aside>
  );
}
