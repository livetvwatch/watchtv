"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import { useApp } from "@/lib/context";
import { getProxyUrl } from "@/lib/proxy-url";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Tv,
  RefreshCw,
  AlertCircle,
  Layers,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";


type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element;
  mozFullScreenElement?: Element;
  msFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void> | void;
  mozCancelFullScreen?: () => Promise<void> | void;
  msExitFullscreen?: () => Promise<void> | void;
};
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
  mozRequestFullScreen?: () => Promise<void> | void;
  msRequestFullscreen?: () => Promise<void> | void;
};
type WebkitVideoElement = HTMLVideoElement & {
  webkitDisplayingFullscreen?: boolean;
  webkitExitFullscreen?: () => void;
  webkitEnterFullscreen?: () => void;
};
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: string) => Promise<void>;
  unlock?: () => void;
};

type StreamStatus = "connecting" | "switching" | "live" | "player-ready" | "offline";

export function VideoPlayer() {
  const {
    currentChannel,
    currentSource,
    setCurrentSourceId,
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    volume,
    setVolume,
    t,
    nextChannel,
    prevChannel,
  } = useApp();

  const videoRef = useRef<HTMLVideoElement>(null);
  const youtubeIframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>("connecting");
  const [sourceRetryToken, setSourceRetryToken] = useState(0);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState<boolean>(false);
  const [availableQualities, setAvailableQualities] = useState<
    { id: number; name: string; height: number }[]
  >([]);
  const [selectedQuality, setSelectedQuality] = useState<number>(-1); // -1 = Auto
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef<number>(0);
  const lastChannelIdRef = useRef<string>(currentChannel.id);
  const failedSourceIdsRef = useRef<Set<string>>(new Set());
  const streamTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const stallTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const failoverRef = useRef<(() => boolean) | null>(null);
  const autoFailoverPendingRef = useRef(false);
  const youtubeFrameReadyRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  const tRef = useRef(t);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    if (currentSource.type !== "youtube") return;

    const handleYoutubeMessage = (event: MessageEvent) => {
      const iframe = youtubeIframeRef.current;
      if (!iframe || event.source !== iframe.contentWindow) return;

      let message: {
        event?: string;
        info?: { playerState?: number };
        infoNumber?: number;
      };
      try {
        message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }

      if (message.event === "onReady") {
        iframe.contentWindow?.postMessage(
          JSON.stringify({
            event: "command",
            func: isPlayingRef.current ? "playVideo" : "pauseVideo",
            args: [],
          }),
          "*"
        );
      }

      if (message.event === "infoDelivery") {
        const playerState = message.info?.playerState;
        if (playerState === 1 || playerState === 3) {
          youtubeFrameReadyRef.current = true;
          if (streamTimeoutRef.current) {
            clearTimeout(streamTimeoutRef.current);
            streamTimeoutRef.current = null;
          }
          setIsLoading(false);
          setStreamError(null);
          setStreamStatus("live");
        } else if (playerState === 0) {
          const switched = failoverRef.current?.() ?? false;
          if (!switched) setStreamStatus("offline");
        } else if (playerState === -1) {
          setStreamStatus("connecting");
        }
      }

      if (message.event === "onError") {
        const switched = failoverRef.current?.();
        if (!switched) {
          setStreamError(tRef.current("Unable to play this YouTube stream.", "এই YouTube stream চালানো যাচ্ছে না।"));
          setStreamStatus("offline");
          setIsLoading(false);
        }
      }
    };

    window.addEventListener("message", handleYoutubeMessage);
    return () => window.removeEventListener("message", handleYoutubeMessage);
  }, [currentSource.type]);

  // Mouse activity tracker for HUD auto-hide
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
      setShowAdvancedControls(false);
    }, 3500);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  // Initialize and attach HLS stream
  useEffect(() => {
    const video = videoRef.current;
    if (!video && currentSource.type !== "youtube") return;

    if (streamTimeoutRef.current) {
      clearTimeout(streamTimeoutRef.current);
      streamTimeoutRef.current = null;
    }
    if (stallTimeoutRef.current) {
      clearTimeout(stallTimeoutRef.current);
      stallTimeoutRef.current = null;
    }

    // Reset state on channel or source change
    setIsLoading(true);
    setStreamError(null);
    setAvailableQualities([]);
    setSelectedQuality(-1);
    setStreamStatus(autoFailoverPendingRef.current ? "switching" : "connecting");
    autoFailoverPendingRef.current = false;
    youtubeFrameReadyRef.current = false;

    if (lastChannelIdRef.current !== currentChannel.id) {
      lastChannelIdRef.current = currentChannel.id;
      retryCountRef.current = 0;
      failedSourceIdsRef.current.clear();
      setStreamStatus("connecting");
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    let failoverTriggered = false;
    // Helper to find and switch to the next untried source for this channel
    const switchNextSource = () => {
      if (failoverTriggered) return true;
      failoverTriggered = true;
      failedSourceIdsRef.current.add(currentSource.id);
      const sources = currentChannel.sources;
      const currentIndex = sources.findIndex((s) => s.id === currentSource.id);
      let nextSource: (typeof sources)[0] | undefined;

      for (let i = 1; i < sources.length; i++) {
        const candidate = sources[(currentIndex + i) % sources.length];
        if (!failedSourceIdsRef.current.has(candidate.id)) {
          nextSource = candidate;
          break;
        }
      }

      if (nextSource) {
        console.log(`[Player] Auto-failover: "${currentSource.name}" failed, switching to "${nextSource.name}"`);
        autoFailoverPendingRef.current = true;
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
        if (streamTimeoutRef.current) {
          clearTimeout(streamTimeoutRef.current);
          streamTimeoutRef.current = null;
        }
        if (stallTimeoutRef.current) {
          clearTimeout(stallTimeoutRef.current);
          stallTimeoutRef.current = null;
        }
        setIsLoading(true);
        setStreamError(null);
        setStreamStatus("switching");
        setCurrentSourceId(nextSource.id);
        return true;
      }
      return false;
    };
    failoverRef.current = switchNextSource;

    let hasStartedPlayback = false;
    const setOffline = (message: string) => {
      setStreamError(message);
      setStreamStatus("offline");
      setIsLoading(false);
      if (stallTimeoutRef.current) {
        clearTimeout(stallTimeoutRef.current);
        stallTimeoutRef.current = null;
      }
    };

    // When media starts playing successfully, clear timeouts and stay on this source
    const handlePlaybackSuccess = () => {
      hasStartedPlayback = true;
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
        streamTimeoutRef.current = null;
      }
      if (stallTimeoutRef.current) {
        clearTimeout(stallTimeoutRef.current);
        stallTimeoutRef.current = null;
      }
      setIsLoading(false);
      setStreamError(null);
      setStreamStatus("live");
      retryCountRef.current = 0;
    };

    const handleLoadedData = () => {
      setIsLoading(false);
    };

    const handleStalledPlayback = () => {
      if (!video || !hasStartedPlayback) return;
      if (stallTimeoutRef.current) clearTimeout(stallTimeoutRef.current);
      stallTimeoutRef.current = setTimeout(() => {
        if (!video) return;
        if (video.paused || video.readyState >= 3) return;
        const switched = switchNextSource();
        if (!switched) {
          setOffline(
            tRef.current(
              "Playback stalled. Please try another source.",
              "স্ট্রিম আটকে গেছে। অনুগ্রহ করে অন্য source চেষ্টা করুন।"
            )
          );
        }
      }, 12000);
    };

    if (video) {
      video.addEventListener("playing", handlePlaybackSuccess);
      video.addEventListener("loadeddata", handleLoadedData);
      video.addEventListener("waiting", handleStalledPlayback);
      video.addEventListener("stalled", handleStalledPlayback);
    }

    streamTimeoutRef.current = setTimeout(() => {
      if (!hasStartedPlayback && !youtubeFrameReadyRef.current) {
        console.warn(`[Player] Connection timeout on "${currentSource.name}". Attempting next source...`);
        const switched = switchNextSource();
        if (!switched) {
          setOffline(
            tRef.current(
              "All stream servers are currently unreachable. Please try again.",
              "কোনো সার্ভার থেকেই স্ট্রিম চালানো সম্ভব হয়নি। অনুগ্রহ করে বিকল্প সার্ভার চেষ্টা করুন।"
            )
          );
        }
      }
    }, 10000);

    // If source is YouTube, we render the YouTube embed iframe instead
    if (currentSource.type === "youtube") {
      return () => {
        if (streamTimeoutRef.current) {
          clearTimeout(streamTimeoutRef.current);
          streamTimeoutRef.current = null;
        }
        if (stallTimeoutRef.current) {
          clearTimeout(stallTimeoutRef.current);
          stallTimeoutRef.current = null;
        }
        failoverRef.current = null;
        if (video) {
          video.removeEventListener("playing", handlePlaybackSuccess);
          video.removeEventListener("loadeddata", handleLoadedData);
          video.removeEventListener("waiting", handleStalledPlayback);
          video.removeEventListener("stalled", handleStalledPlayback);
        }
      };
    }

    if (!video) return;

    // Ensure HLS stream passes through our Next.js proxy to avoid CORS/mixed-content blocks
    const streamUrl = currentSource.url ? getProxyUrl(currentSource.url) : null;

    if (!streamUrl) {
      if (!switchNextSource()) {
        setOffline("Stream URL unavailable");
      }
      return () => {
        if (streamTimeoutRef.current) {
          clearTimeout(streamTimeoutRef.current);
          streamTimeoutRef.current = null;
        }
        if (stallTimeoutRef.current) {
          clearTimeout(stallTimeoutRef.current);
          stallTimeoutRef.current = null;
        }
        failoverRef.current = null;
        video.removeEventListener("playing", handlePlaybackSuccess);
        video.removeEventListener("loadeddata", handleLoadedData);
        video.removeEventListener("waiting", handleStalledPlayback);
        video.removeEventListener("stalled", handleStalledPlayback);
      };
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 60,
        maxBufferLength: 30,
        liveSyncDurationCount: 3,
        manifestLoadingTimeOut: 10000,
        levelLoadingTimeOut: 10000,
        fragLoadingTimeOut: 10000,
      });

      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        setIsLoading(false);
        setStreamError(null);
        // Ensure volume is 100% unmuted on channel selection
        video.muted = false;
        video.volume = 1.0;
        if (isPlayingRef.current) {
          video.play().catch(() => {
            // Autoplay with sound might only be blocked on cold page load before first interaction
            video.muted = true;
            setIsMuted(true);
            video.play().catch(() => {});
          });
        }

        // Parse quality levels
        if (data.levels.length > 0) {
          const qualities = data.levels
            .map((lvl, index) => ({
              id: index,
              height: lvl.height,
              name: lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)}k`,
            }))
            .sort((a, b) => b.height - a.height);
          setAvailableQualities(qualities);
          if (qualities.length === 1) {
            setSelectedQuality(qualities[0].id);
          }
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              retryCountRef.current += 1;
              if (retryCountRef.current <= 1) {
                hls.startLoad();
              } else {
                const switched = switchNextSource();
                if (!switched) {
                  hls.destroy();
                  setOffline(
                    tRef.current(
                      "Unable to connect to stream server. Please try alternative source.",
                      "স্ট্রিম সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি। বিকল্প সার্ভার চেষ্টা করুন।"
                    )
                  );
                }
              }
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default: {
              const switched = switchNextSource();
              if (!switched) {
                hls.destroy();
                setOffline(
                  tRef.current(
                    "Playback error. Please try alternative source.",
                    "প্লেব্যাক ত্রুটি। অনুগ্রহ করে বিকল্প সার্ভার নির্বাচন করুন।"
                  )
                );
              }
              break;
            }
          }
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Native Safari HLS
      video.src = streamUrl;
      const handleNativeLoadedMetadata = () => {
        setIsLoading(false);
        video.muted = false;
        video.volume = 1.0;
        if (isPlayingRef.current) video.play().catch(() => {});
      };
      const handleNativeError = () => {
        const switched = switchNextSource();
        if (!switched) {
          setOffline(
            tRef.current("Stream playback error in browser.", "ব্রাউজারে স্ট্রিম চালাতে ত্রুটি হয়েছে।")
          );
        }
      };
      video.addEventListener("loadedmetadata", handleNativeLoadedMetadata);
      video.addEventListener("error", handleNativeError);
      return () => {
        if (streamTimeoutRef.current) {
          clearTimeout(streamTimeoutRef.current);
          streamTimeoutRef.current = null;
        }
        if (stallTimeoutRef.current) {
          clearTimeout(stallTimeoutRef.current);
          stallTimeoutRef.current = null;
        }
        failoverRef.current = null;
        video.removeEventListener("playing", handlePlaybackSuccess);
        video.removeEventListener("loadeddata", handleLoadedData);
        video.removeEventListener("waiting", handleStalledPlayback);
        video.removeEventListener("stalled", handleStalledPlayback);
        video.removeEventListener("loadedmetadata", handleNativeLoadedMetadata);
        video.removeEventListener("error", handleNativeError);
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
      };
    } else {
      if (!switchNextSource()) {
        setOffline("HLS playback not supported on this browser.");
      }
    }

    return () => {
      if (streamTimeoutRef.current) {
        clearTimeout(streamTimeoutRef.current);
        streamTimeoutRef.current = null;
      }
      if (stallTimeoutRef.current) {
        clearTimeout(stallTimeoutRef.current);
        stallTimeoutRef.current = null;
      }
      failoverRef.current = null;
      video.removeEventListener("playing", handlePlaybackSuccess);
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("waiting", handleStalledPlayback);
      video.removeEventListener("stalled", handleStalledPlayback);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [
    currentChannel.id,
    currentChannel.sources,
    currentSource.id,
    currentSource.name,
    currentSource.url,
    currentSource.type,
    setCurrentSourceId,
    setIsMuted,
    sourceRetryToken,
  ]);

  // Sync play/pause with state
  useEffect(() => {
    const video = videoRef.current;
    if (!video || currentSource.type === "youtube") return;

    if (isPlaying && video.paused) {
      video.play().catch(() => {});
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying, currentSource.type]);

  // Sync volume and mute
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    video.volume = volume;
  }, [volume, isMuted]);

  useEffect(() => {
    if (currentSource.type !== "youtube") return;
    const frame = youtubeIframeRef.current?.contentWindow;
    frame?.postMessage(
      JSON.stringify({
        event: "command",
        func: isPlaying ? "playVideo" : "pauseVideo",
        args: [],
      }),
      "*"
    );
    frame?.postMessage(
      JSON.stringify({
        event: "command",
        func: isMuted ? "mute" : "unMute",
        args: [],
      }),
      "*"
    );
    frame?.postMessage(
      JSON.stringify({
        event: "command",
        func: "setVolume",
        args: [Math.round(volume * 100)],
      }),
      "*"
    );
  }, [currentSource.type, isPlaying, isMuted, volume]);

  // Helper to safely lock orientation to landscape on mobile
  const tryLockLandscape = () => {
    if (typeof window !== "undefined" && window.screen?.orientation) {
      const orientation = window.screen.orientation as LockableOrientation;
      if (typeof orientation.lock === "function") {
        orientation.lock("landscape").catch(() => {});
      }
    }
  };

  // Helper to unlock orientation on mobile
  const tryUnlockOrientation = () => {
    if (typeof window !== "undefined" && window.screen?.orientation) {
      const orientation = window.screen.orientation as LockableOrientation;
      if (typeof orientation.unlock === "function") {
        try {
          orientation.unlock();
        } catch {}
      }
    }
  };

  // Cross-browser & Cross-device Fullscreen Toggle (Desktop, Android, iOS Safari, WebViews)
  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    const video = videoRef.current;
    const doc = typeof document !== "undefined" ? (document as FullscreenDocument) : null;
    if (!doc) return;

    const isDocFs = Boolean(
      doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement
    );
    const isVideoFs = Boolean(video && (video as WebkitVideoElement).webkitDisplayingFullscreen);
    const currentlyActive = isDocFs || isVideoFs || isFullscreen || isCssFullscreen;

    if (currentlyActive) {
      // 1. Exit CSS Fullscreen if active
      if (isCssFullscreen) {
        setIsCssFullscreen(false);
      }

      // 2. Exit standard or webkit document fullscreen
      if (isDocFs) {
        try {
          if (doc.exitFullscreen) {
            await doc.exitFullscreen();
          } else if (doc.webkitExitFullscreen) {
            await doc.webkitExitFullscreen();
          } else if (doc.mozCancelFullScreen) {
            await doc.mozCancelFullScreen();
          } else if (doc.msExitFullscreen) {
            await doc.msExitFullscreen();
          }
        } catch (err) {
          console.warn("[Player] Exit fullscreen error:", err);
        }
      }

      // 3. Exit iOS WebKit native video fullscreen
      if (video && typeof (video as WebkitVideoElement).webkitExitFullscreen === "function") {
        try {
          (video as WebkitVideoElement).webkitExitFullscreen?.();
        } catch {}
      }

      tryUnlockOrientation();
      setIsFullscreen(false);
      return;
    }

    // Entering Fullscreen:
    // Strategy A: Standard / WebKit HTML5 container fullscreen (Desktop, Android, iPad)
    if (container) {
      try {
        if (typeof container.requestFullscreen === "function") {
          await container.requestFullscreen();
          setIsFullscreen(true);
          tryLockLandscape();
          return;
        } else if (typeof (container as FullscreenElement).webkitRequestFullscreen === "function") {
          await (container as FullscreenElement).webkitRequestFullscreen?.();
          setIsFullscreen(true);
          tryLockLandscape();
          return;
        } else if (typeof (container as FullscreenElement).mozRequestFullScreen === "function") {
          await (container as FullscreenElement).mozRequestFullScreen?.();
          setIsFullscreen(true);
          tryLockLandscape();
          return;
        } else if (typeof (container as FullscreenElement).msRequestFullscreen === "function") {
          await (container as FullscreenElement).msRequestFullscreen?.();
          setIsFullscreen(true);
          tryLockLandscape();
          return;
        }
      } catch (err) {
        console.warn("[Player] Native container requestFullscreen failed, trying fallbacks:", err);
      }
    }

    // Strategy B: iOS Safari iPhone native video fullscreen (HTMLVideoElement.webkitEnterFullscreen)
    if (video && typeof (video as WebkitVideoElement).webkitEnterFullscreen === "function") {
      try {
        (video as WebkitVideoElement).webkitEnterFullscreen?.();
        setIsFullscreen(true);
        return;
      } catch (err) {
        console.warn("[Player] webkitEnterFullscreen failed, falling back to CSS fullscreen:", err);
      }
    }

    // Strategy C: CSS Fullscreen fallback (WebViews, in-app browsers, YouTube embeds on iOS)
    setIsCssFullscreen(true);
    setIsFullscreen(true);
    tryLockLandscape();
  }, [isFullscreen, isCssFullscreen, setIsCssFullscreen]);

  // Listen for native and iOS fullscreen change events
  useEffect(() => {
    const handleFullscreenChange = () => {
      const doc = document as FullscreenDocument;
      const isDocFs = Boolean(
        doc.fullscreenElement ||
        doc.webkitFullscreenElement ||
        doc.mozFullScreenElement ||
        doc.msFullscreenElement
      );
      if (!isDocFs && !isCssFullscreen) {
        setIsFullscreen(false);
        tryUnlockOrientation();
      } else if (isDocFs) {
        setIsFullscreen(true);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    const video = videoRef.current;
    const handleWebkitBegin = () => setIsFullscreen(true);
    const handleWebkitEnd = () => {
      setIsFullscreen(false);
      tryUnlockOrientation();
    };

    if (video) {
      video.addEventListener("webkitbeginfullscreen", handleWebkitBegin);
      video.addEventListener("webkitendfullscreen", handleWebkitEnd);
    }

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
      if (video) {
        video.removeEventListener("webkitbeginfullscreen", handleWebkitBegin);
        video.removeEventListener("webkitendfullscreen", handleWebkitEnd);
      }
    };
  }, [isCssFullscreen]);

  // Lock body scroll when CSS fullscreen mode is active
  useEffect(() => {
    if (isCssFullscreen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isCssFullscreen]);

  // Quality switch handler
  const handleQualityChange = (levelIndex: number) => {
    setSelectedQuality(levelIndex);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  // Keyboard shortcut listener for active player
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Leave keyboard controls to focused form fields and buttons. In particular,
      // Space on a volume/mute control must not also toggle video playback.
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (
        target?.isContentEditable ||
        target?.closest("input, textarea, select, button, [role='slider'], [contenteditable='true']")
      ) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          setIsPlaying(!isPlaying);
          break;
        case "KeyF":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "Escape":
          if (isCssFullscreen || isFullscreen) {
            e.preventDefault();
            toggleFullscreen();
          }
          break;
        case "KeyM":
          e.preventDefault();
          setIsMuted(!isMuted);
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.1));
          setIsMuted(false);
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.1));
          break;
        case "ArrowRight":
          e.preventDefault();
          nextChannel();
          break;
        case "ArrowLeft":
          e.preventDefault();
          prevChannel();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isPlaying,
    isMuted,
    volume,
    isFullscreen,
    isCssFullscreen,
    setIsPlaying,
    setIsMuted,
    toggleFullscreen,
    setVolume,
    nextChannel,
    prevChannel,
  ]);

  const handleManualSourceSelect = (sourceId: string) => {
    failedSourceIdsRef.current.clear();
    autoFailoverPendingRef.current = false;
    setIsLoading(true);
    setStreamError(null);
    setStreamStatus("connecting");
    setCurrentSourceId(sourceId);
    setSourceRetryToken((token) => token + 1);
  };

  const handleYoutubeFrameLoad = () => {
    youtubeIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: "watchtv-youtube-player" }),
      "*"
    );
    youtubeIframeRef.current?.contentWindow?.postMessage(
      JSON.stringify({
        event: "command",
        func: isPlayingRef.current ? "playVideo" : "pauseVideo",
        args: [],
      }),
      "*"
    );
  };

  const handleYoutubeFrameError = () => {
    const switched = failoverRef.current?.() ?? false;
    if (!switched) {
      setStreamError(
        tRef.current(
          "Unable to load the YouTube player. Please try another source.",
          "YouTube প্লেয়ার লোড করা যায়নি। অন্য source চেষ্টা করুন।"
        )
      );
      setStreamStatus("offline");
      setIsLoading(false);
    }
  };

  // Mobile & Touch interaction handler
  const handleTouchInteraction = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
      setShowAdvancedControls(false);
    }, 4000);
  }, []);

  const handleVideoClick = () => {
    // If controls are currently hidden, reveal them on first tap without pausing
    if (!showControls) {
      setShowControls(true);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setShowAdvancedControls(false);
      }, 4000);
      return;
    }
    setIsPlaying(!isPlaying);
  };

  const handleVideoDoubleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleFullscreen();
  };

  const visibleStreamStatus =
    streamError || streamStatus === "offline"
      ? "offline"
      : streamStatus === "live" && !isPlaying
      ? "paused"
      : streamStatus;
  const streamStatusLabel =
    visibleStreamStatus === "live"
      ? t("LIVE", "সরাসরি")
      : visibleStreamStatus === "switching"
      ? t("TRYING BACKUP", "বিকল্প উৎস চেষ্টা হচ্ছে")
      : visibleStreamStatus === "offline"
      ? t("OFFLINE", "অফলাইন")
      : visibleStreamStatus === "paused"
      ? t("PAUSED", "বিরতি")
      : visibleStreamStatus === "player-ready"
      ? t("PLAYER READY", "প্লেয়ার প্রস্তুত")
      : t("CONNECTING", "সংযোগ হচ্ছে");
  const streamStatusDotClass =
    visibleStreamStatus === "live"
      ? "bg-emerald-500"
      : visibleStreamStatus === "offline"
      ? "bg-rose-500"
      : visibleStreamStatus === "paused"
      ? "bg-gray-400"
      : visibleStreamStatus === "player-ready"
      ? "bg-sky-400"
      : "bg-amber-400 animate-pulse";
  const officialSportsService = currentChannel.category === "sports" && currentChannel.id.startsWith("sony")
    ? { name: "SonyLIV", url: "https://www.sonyliv.com/" }
    : currentChannel.category === "sports" && currentChannel.id.startsWith("star")
    ? { name: "JioHotstar", url: "https://www.hotstar.com/in" }
    : null;

  return (
    <div
      className={`relative w-full transition-all duration-500 ${
        isFullscreen || isCssFullscreen
          ? "fixed inset-0 z-50 bg-black p-0 m-0 w-screen h-screen flex items-center justify-center overflow-hidden"
          : "rounded-2xl"
      }`}
    >
      {/* Ambilight / Dynamic Ambient Backlight Glow */}
      {!(isFullscreen || isCssFullscreen) && (
        <div
          className="absolute -inset-2 sm:-inset-4 rounded-3xl opacity-40 blur-2xl pointer-events-none transition-all duration-1000"
          style={{
            background: `radial-gradient(circle, ${currentChannel.themeColor} 0%, transparent 70%)`,
          }}
        />
      )}

      {/* Main Video Frame */}
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setShowControls(false);
          setShowAdvancedControls(false);
        }}
        onTouchStart={handleTouchInteraction}
        className={`relative w-full bg-black overflow-hidden select-none transition-all duration-300 ${
          isFullscreen || isCssFullscreen
            ? "fixed inset-0 z-50 w-full h-full max-w-none max-h-none rounded-none border-0 shadow-none ring-0 aspect-auto flex items-center justify-center"
            : "player-glass-frame aspect-video rounded-[28px] group"
        }`}
        style={!(isFullscreen || isCssFullscreen) ? { "--player-glow": `${currentChannel.themeColor}42` } as React.CSSProperties : undefined}
      >
        {currentSource.type === "youtube" ? (
          /* Official YouTube 24/7 Live Stream Embed */
          <div className="w-full h-full relative">
            <iframe
              ref={youtubeIframeRef}
              key={currentSource.id}
              src={
                currentSource.channelId
                  ? `https://www.youtube.com/embed/live_stream?channel=${currentSource.channelId}&autoplay=1&mute=${isMuted ? 1 : 0}&enablejsapi=1&rel=0&playsinline=1&modestbranding=1`
                  : `https://www.youtube.com/embed/${
                      currentSource.youtubeId || "GATXTJQvlNs"
                    }?autoplay=1&mute=${isMuted ? 1 : 0}&enablejsapi=1&rel=0&playsinline=1&modestbranding=1`
              }
              title={`${currentChannel.name} Live`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              onLoad={handleYoutubeFrameLoad}
              onError={handleYoutubeFrameError}
              className="w-full h-full border-0 absolute inset-0"
            />
          </div>
        ) : (
          /* Direct HLS HTML5 Video Player */
          <video
            ref={videoRef}
            playsInline
            autoPlay
            className="w-full h-full object-contain bg-black cursor-pointer"
            onClick={handleVideoClick}
            onDoubleClick={handleVideoDoubleClick}
          />
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3 backdrop-blur-sm z-20 pointer-events-none">
            <div className="relative w-14 h-14">
              <div
                className="w-full h-full rounded-full border-4 border-t-rose-500 border-white/10 animate-spin"
                style={{ borderTopColor: currentChannel.themeColor }}
              />
              <Tv className="w-6 h-6 text-white absolute inset-0 m-auto" />
            </div>
            <p className="text-sm font-semibold text-gray-200">
              {streamStatus === "switching"
                ? t("Trying another stream source...", "অন্য stream source চেষ্টা হচ্ছে...")
                : t("Connecting to Live Broadcast...", "লাইভ সম্প্রচারে যুক্ত হচ্ছে...")}
            </p>
            <p className="text-xs text-gray-400 font-mono">
              {currentChannel.name} • {currentSource.name}
            </p>
          </div>
        )}

        {/* Stream Error Overlay with 1-Click Fallback */}
        {streamError && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-6 text-center z-20 backdrop-blur-md">
            <div className="w-12 h-12 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mb-3">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">
              {t("Stream Currently Offline or Blocked", "স্ট্রিম সংযোগে সাময়িক সমস্যা")}
            </h3>
            <p className="text-xs text-gray-400 max-w-md mb-4">{streamError}</p>

            {officialSportsService && (
              <a
                href={officialSportsService.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {t(`Open ${officialSportsService.name} for live sports`, `${officialSportsService.name}-এ লাইভ স্পোর্টস দেখুন`)}
              </a>
            )}

            <div className="flex flex-wrap gap-2.5 justify-center">
              {currentChannel.sources.map((src) => (
                <button
                  key={src.id}
                  onClick={() => handleManualSourceSelect(src.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
                    src.id === currentSource.id
                      ? "bg-rose-600 text-white"
                      : "bg-white/10 hover:bg-white/20 text-gray-200 border border-white/10"
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {src.id === currentSource.id
                      ? `${t("Retry", "আবার চেষ্টা করুন")}: ${src.name}`
                      : `${t("Switch to", "যান:")} ${src.name}`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Channel and live status */}
        <div
          className={`absolute top-3 left-3 right-3 z-30 transition-opacity duration-300 pointer-events-none sm:top-4 sm:left-4 sm:right-4 ${
            showControls ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            role="status"
            aria-live="polite"
            title={currentSource.name}
            className="player-glass-pill inline-flex max-w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 pointer-events-auto"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${streamStatusDotClass}`}
              />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/80">
              {streamStatusLabel}
            </span>
            <span className="text-white/40">|</span>
            <span className="truncate text-xs font-semibold text-white">
              {currentChannel.name}
            </span>
          </div>
        </div>

        {/* Bottom HUD Controls Overlay */}
        <div
          className={`absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-black/35 via-black/10 to-transparent px-3 pb-3 pt-10 transition-opacity duration-300 sm:px-4 sm:pb-4 ${
            showControls ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          <div className="player-glass-hud flex flex-col gap-2 rounded-[24px] p-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-3">
            <div className="flex min-w-0 items-center justify-between gap-1 sm:justify-start sm:gap-2">
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={prevChannel}
                  title={t("Previous Channel (←)", "আগের চ্যানেল (←)")}
                  aria-label={t("Previous channel", "আগের চ্যানেল")}
                  className="player-glass-icon hidden h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:flex"
                >
                  <ChevronLeft className="h-5 w-5 drop-shadow-sm" />
                </button>
                {currentSource.type !== "youtube" && (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(!isPlaying)}
                    title={isPlaying ? t("Pause (Space)", "থামান") : t("Play (Space)", "চালান")}
                    aria-label={isPlaying ? t("Pause playback", "ভিডিও থামান") : t("Resume playback", "ভিডিও চালান")}
                    className="player-glass-play flex h-10 w-10 items-center justify-center rounded-full text-white transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-white" />
                    ) : (
                      <Play className="ml-0.5 h-4 w-4 fill-white" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={nextChannel}
                  title={t("Next Channel (→)", "পরের চ্যানেল (→)")}
                  aria-label={t("Next channel", "পরের চ্যানেল")}
                  className="player-glass-icon hidden h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:flex"
                >
                  <ChevronRight className="h-5 w-5 drop-shadow-sm" />
                </button>
              </div>

              <div className="player-glass-chip flex h-10 min-w-0 items-center gap-1 rounded-full px-1.5 transition sm:gap-2 sm:px-2.5">
                <button
                  type="button"
                  onClick={() => setIsMuted(!isMuted)}
                  title={isMuted ? t("Unmute (M)", "সাউন্ড অন") : t("Mute (M)", "মিউট")}
                  aria-label={isMuted ? t("Unmute", "সাউন্ড চালু") : t("Mute", "সাউন্ড বন্ধ")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-[18px] w-[18px] text-rose-300" />
                  ) : (
                    <Volume2 className="h-[18px] w-[18px]" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label={t("Volume", "ভলিউম")}
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const newVol = parseFloat(e.target.value);
                    setVolume(newVol);
                    setIsMuted(newVol === 0);
                  }}
                  className="h-1 w-12 cursor-pointer appearance-none rounded-full bg-white/30 accent-rose-400 sm:w-20"
                />
                <span className="hidden min-w-8 text-right text-[10px] font-semibold tabular-nums text-white/85 drop-shadow-sm sm:inline">
                  {isMuted ? "0%" : `${Math.round(volume * 100)}%`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowAdvancedControls((visible) => !visible)}
                aria-label={t("More player controls", "আরও প্লেয়ার কন্ট্রোল")}
                aria-expanded={showAdvancedControls}
                aria-controls="player-advanced-controls"
                className="player-glass-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/90 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={
                  isFullscreen || isCssFullscreen
                    ? t("Exit Fullscreen", "ফুলস্ক্রিন বন্ধ")
                    : t("Fullscreen", "ফুলস্ক্রিন")
                }
                title={
                  isFullscreen || isCssFullscreen
                    ? t("Exit Fullscreen (F)", "ফুলস্ক্রিন বন্ধ (F)")
                    : t("Fullscreen (F)", "ফুলস্ক্রিন (F)")
                }
                className="player-glass-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/90 transition hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {isFullscreen || isCssFullscreen ? (
                  <Minimize className="h-4 w-4 text-rose-200 drop-shadow-sm" />
                ) : (
                  <Maximize className="h-4 w-4 drop-shadow-sm" />
                )}
              </button>
            </div>

            <div
              id="player-advanced-controls"
              className={`${showAdvancedControls ? "flex" : "hidden"} min-w-0 items-center gap-2 sm:flex sm:justify-end`}
            >
              <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={prevChannel}
                  title={t("Previous Channel", "আগের চ্যানেল")}
                  aria-label={t("Previous channel", "আগের চ্যানেল")}
                  className="player-glass-icon flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronLeft className="h-5 w-5 drop-shadow-sm" />
                </button>
                <button
                  type="button"
                  onClick={nextChannel}
                  title={t("Next Channel", "পরের চ্যানেল")}
                  aria-label={t("Next channel", "পরের চ্যানেল")}
                  className="player-glass-icon flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <ChevronRight className="h-5 w-5 drop-shadow-sm" />
                </button>
              </div>

              {currentChannel.sources.length > 1 && (
                <div className="relative min-w-0 flex-1 sm:max-w-48 sm:flex-none">
                  <select
                    aria-label={t("Stream source", "স্ট্রিম সোর্স")}
                    title={t("Stream source", "স্ট্রিম সোর্স")}
                    value={currentSource.id}
                    onChange={(e) => handleManualSourceSelect(e.target.value)}
                    className="player-glass-chip h-9 w-full cursor-pointer appearance-none truncate rounded-xl py-0 pl-3 pr-8 text-xs font-medium text-white outline-none transition focus-visible:ring-2 focus-visible:ring-white/60"
                  >
                    {currentChannel.sources.map((src) => (
                      <option key={src.id} value={src.id} className="bg-slate-900 text-white">
                        {src.name}
                      </option>
                    ))}
                  </select>
                  <Layers className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/75" />
                </div>
              )}

              {availableQualities.length > 0 && currentSource.type !== "youtube" && (
                <label className="player-glass-chip flex h-9 shrink-0 items-center gap-2 rounded-xl px-2.5 text-xs text-white/90 transition">
                  <span>{t("Quality", "মান")}</span>
                  <select
                    aria-label={t("Video quality", "ভিডিও রেজোলিউশন")}
                    title={
                      availableQualities.length > 1
                        ? t("Choose video quality", "ভিডিও রেজোলিউশন বেছে নিন")
                        : t(
                            "This stream only provides one resolution",
                            "এই স্ট্রিমে শুধু একটি রেজোলিউশন পাওয়া যায়"
                          )
                    }
                    value={selectedQuality}
                    disabled={availableQualities.length === 1}
                    onChange={(e) => handleQualityChange(Number(e.target.value))}
                    className="h-full cursor-pointer bg-transparent pr-0.5 font-semibold text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {availableQualities.length > 1 && (
                      <option value={-1} className="bg-slate-900 text-white">
                        {t("Auto", "স্বয়ংক্রিয়")}
                      </option>
                    )}
                    {availableQualities.map((quality) => (
                      <option
                        key={quality.id}
                        value={quality.id}
                        className="bg-slate-900 text-white"
                      >
                        {quality.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
