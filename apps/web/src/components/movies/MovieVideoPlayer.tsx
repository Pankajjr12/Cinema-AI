"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Subtitles,
  PictureInPicture2,
  ArrowLeft,
  X,
  Film,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { getAccessToken } from "@/lib/auth";

interface MovieVideoPlayerProps {
  movieId: string;
  videoUrl?: string | null;
  previewUrl?: string | null;
  title: string;
  genre?: string;
  releaseDate?: string;
  duration?: number;
}

interface YouTubePlayer {
  getVideoUrl: () => string;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getIframe: () => HTMLIFrameElement;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  destroy: () => void;
}

interface YouTubeEvent {
  target: YouTubePlayer;
  data: number;
}

interface YouTubePlayerOptions {
  height: string;
  width: string;
  videoId: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: YouTubeEvent) => void;
    onStateChange?: (event: YouTubeEvent) => void;
    onError?: (event: { data: number }) => void;
  };
}

interface YouTubeAPI {
  Player: new (
    element: HTMLElement,
    options: YouTubePlayerOptions
  ) => YouTubePlayer;
}

interface WatchHistoryResponse {
  data: Array<{
    movieId: string;
    progress: number;
    duration: number;
  }>;
}

declare global {
  interface Window {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(
      remaining
    ).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
};

function CinplexLogo({ size = "normal" }: { size?: "normal" | "large" }) {
  return (
    <div
      aria-label="CINPLEX"
      className={`flex shrink-0 select-none items-center font-black tracking-[-0.075em] ${
        size === "large" ? "text-2xl sm:text-3xl" : "text-sm sm:text-lg"
      }`}
    >
      <span className="text-white">CIN</span>
      <span className="text-[#b64b70]">PLEX</span>
    </div>
  );
}

function getYouTubeVideoId(value?: string | null): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];

      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com"
    ) {
      const id =
        url.searchParams.get("v") ||
        url.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/)?.[1];

      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    return null;
  } catch {
    return null;
  }
}

export default function MovieVideoPlayer({
  movieId,
  videoUrl,
  previewUrl,
  title,
  genre,
  releaseDate,
  duration,
}: MovieVideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const youtubeMountRef = useRef<HTMLDivElement>(null);
  const youtubePlayerRef = useRef<YouTubePlayer | null>(null);

  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Watch-history refs
  const resumeProgressRef = useRef(0);
  const resumeAppliedRef = useRef(false);
  const historyInitializedRef = useRef(false);
  const historySaveInFlightRef = useRef(false);
  const historyLoadingRef = useRef(false);

  const [resumeProgress, setResumeProgress] = useState(0);

  const [mounted, setMounted] = useState(false);
  const [youtubeApiReady, setYoutubeApiReady] = useState(false);
  const [youtubeReady, setYoutubeReady] = useState(false);

  const youtubeVideoId = getYouTubeVideoId(videoUrl);
  const isYouTube = Boolean(youtubeVideoId);

  const [playing, setPlaying] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [error, setError] = useState(false);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Load saved watch progress for authenticated users.
  useEffect(() => {
    let active = true;

    resumeProgressRef.current = 0;
    resumeAppliedRef.current = false;
    historyInitializedRef.current = false;
    historyLoadingRef.current = true;

    setResumeProgress(0);

    if (!getAccessToken() || !movieId) {
      historyLoadingRef.current = false;
      return;
    }

    const loadWatchHistory = async () => {
      try {
        const response = await apiFetch<WatchHistoryResponse>(
          "/watch-history?page=1&limit=100"
        );

        if (!active) return;

        const savedMovie = response.data?.find(
          (item) => item.movieId === movieId
        );

        if (savedMovie) {
          historyInitializedRef.current = true;

          if (
            savedMovie.progress > 0 &&
            savedMovie.duration > savedMovie.progress
          ) {
            resumeProgressRef.current = savedMovie.progress;
            setResumeProgress(savedMovie.progress);
          }
        }
      } catch (error) {
        console.error("CINPLEX watch history loading failed:", error);
      } finally {
        if (active) {
          historyLoadingRef.current = false;
        }
      }
    };

    void loadWatchHistory();

    return () => {
      active = false;
      historyLoadingRef.current = false;
    };
  }, [movieId]);

  // Save watch progress to the backend.
  const saveWatchProgress = useCallback(async () => {
    if (
      !movieId ||
      !getAccessToken() ||
      historyLoadingRef.current ||
      historySaveInFlightRef.current
    ) {
      return;
    }
    let current = 0;
    let total = 0;

    try {
      if (isYouTube) {
        const player = youtubePlayerRef.current;

        if (!player) return;

        current = player.getCurrentTime() || 0;
        total = player.getDuration() || 0;
      } else {
        const video = videoRef.current;

        if (!video) return;

        current = video.currentTime || 0;
        total = video.duration || 0;
      }

      if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) {
        return;
      }

      const durationSeconds = Math.floor(total);

      const progressSeconds = Math.min(Math.floor(current), durationSeconds);

      historySaveInFlightRef.current = true;

      const payload = {
        progress: progressSeconds,
        duration: durationSeconds,
      };

      if (!historyInitializedRef.current) {
        await apiFetch(`/watch-history/${movieId}`, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        historyInitializedRef.current = true;
      } else {
        await apiFetch(`/watch-history/${movieId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      }
    } catch (error) {
      console.error("CINPLEX watch progress saving failed:", error);
    } finally {
      historySaveInFlightRef.current = false;
    }
  }, [movieId, isYouTube]);

  // Resume playback at the saved position.
  useEffect(() => {
    if (resumeProgress <= 0 || resumeAppliedRef.current) {
      return;
    }

    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!youtubeReady || !player) return;

      try {
        const total = player.getDuration();

        if (total > resumeProgress) {
          player.seekTo(resumeProgress, true);
          setCurrentTime(resumeProgress);
          resumeAppliedRef.current = true;
        }
      } catch {
        // YouTube may not be ready to seek yet.
      }

      return;
    }

    const video = videoRef.current;

    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
      return;
    }

    if (resumeProgress < video.duration) {
      video.currentTime = resumeProgress;
      setCurrentTime(resumeProgress);
      resumeAppliedRef.current = true;
    }
  }, [resumeProgress, isYouTube, youtubeReady, videoDuration]);

  // Load the official YouTube IFrame API.
  useEffect(() => {
    if (!isYouTube) return;

    if (window.YT?.Player) {
      setYoutubeApiReady(true);
      return;
    }

    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      setYoutubeApiReady(true);
    };

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );

    if (!existingScript) {
      const script = document.createElement("script");

      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;

      document.head.appendChild(script);
    }

    return () => {
      window.onYouTubeIframeAPIReady = previousCallback;
    };
  }, [isYouTube]);

  const showControls = useCallback(() => {
    setControlsVisible(true);

    if (hideControlsTimer.current) {
      clearTimeout(hideControlsTimer.current);
    }

    if (playing && !showPreview && !isFullscreen) {
      hideControlsTimer.current = setTimeout(() => {
        setControlsVisible(false);
        setSettingsOpen(false);
      }, 3000);
    }
  }, [playing, showPreview, isFullscreen]);

  useEffect(() => {
    showControls();

    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, [showControls]);

  // Save progress every 15 seconds while playing.
  useEffect(() => {
    if (!playing || !getAccessToken()) return;

    const interval = window.setInterval(() => {
      void saveWatchProgress();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [playing, saveWatchProgress]);

  // Initialize YouTube immediately behind the preview.
  useEffect(() => {
    const container = youtubeMountRef.current;

    if (
      !isYouTube ||
      !youtubeVideoId ||
      !youtubeApiReady ||
      !container ||
      !window.YT?.Player ||
      youtubePlayerRef.current
    ) {
      return;
    }

    let active = true;
    let createdPlayer: YouTubePlayer | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const mountElement = document.createElement("div");

    mountElement.style.position = "absolute";
    mountElement.style.inset = "0";
    mountElement.style.width = "100%";
    mountElement.style.height = "100%";

    container.appendChild(mountElement);

    const playerInstance = new window.YT.Player(mountElement, {
      width: String(container.clientWidth || 640),
      height: String(container.clientHeight || 360),
      videoId: youtubeVideoId,

      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        playsinline: 1,
        rel: 0,
        iv_load_policy: 3,
        enablejsapi: 1,
        origin: window.location.origin,
      },

      events: {
        onReady: (event) => {
          if (!active) {
            event.target.destroy();
            return;
          }

          const readyPlayer = event.target;

          createdPlayer = readyPlayer;
          youtubePlayerRef.current = readyPlayer;

          const iframe = readyPlayer.getIframe();

          const resizeYouTubePlayer = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;

            if (!width || !height) return;

            iframe.style.setProperty("position", "absolute", "important");
            iframe.style.setProperty("top", "0", "important");
            iframe.style.setProperty("left", "0", "important");
            iframe.style.setProperty("width", `${width}px`, "important");
            iframe.style.setProperty("height", `${height}px`, "important");
            iframe.style.setProperty("min-width", `${width}px`, "important");
            iframe.style.setProperty("min-height", `${height}px`, "important");
            iframe.style.setProperty("max-width", "none", "important");
            iframe.style.setProperty("max-height", "none", "important");
            iframe.style.setProperty("border", "0", "important");
            iframe.style.setProperty("display", "block", "important");
          };

          resizeYouTubePlayer();

          resizeObserver = new ResizeObserver(() => {
            resizeYouTubePlayer();
          });

          resizeObserver.observe(container);

          setVideoDuration(readyPlayer.getDuration() || 0);

          readyPlayer.setVolume(Math.round(volume * 100));

          if (muted) {
            readyPlayer.mute();
          }

          readyPlayer.setPlaybackRate(playbackRate);

          setYoutubeReady(true);
        },

        onStateChange: (event) => {
          if (!active) return;

          // Playing
          if (event.data === 1) {
            setPlaying(true);
            setShowPreview(false);
            setHasEnded(false);
            setError(false);
            setControlsVisible(true);
          }

          // Paused
          if (event.data === 2) {
            setPlaying(false);
            setControlsVisible(true);
            void saveWatchProgress();
          }

          // Ended
          if (event.data === 0) {
            setPlaying(false);
            setHasEnded(true);
            setShowPreview(true);
            setControlsVisible(true);
            void saveWatchProgress();
          }
        },

        onError: (event) => {
          if (!active) return;

          console.error("CINPLEX YouTube error:", event.data);

          setError(true);
          setPlaying(false);
          setShowPreview(true);
        },
      },
    });

    return () => {
      active = false;

      resizeObserver?.disconnect();

      try {
        (createdPlayer ?? playerInstance).destroy();
      } catch (destroyError) {
        console.warn("CINPLEX YouTube cleanup:", destroyError);
      }

      if (youtubePlayerRef.current === createdPlayer) {
        youtubePlayerRef.current = null;
      }

      if (mountElement.parentNode === container) {
        container.removeChild(mountElement);
      }

      setYoutubeReady(false);
    };
  }, [
    isYouTube,
    youtubeVideoId,
    youtubeApiReady,
    saveWatchProgress,
    volume,
    muted,
    playbackRate,
  ]);

  // Synchronize YouTube playback progress.
  useEffect(() => {
    if (!isYouTube || !playing || !youtubePlayerRef.current) {
      return;
    }

    const interval = window.setInterval(() => {
      const player = youtubePlayerRef.current;

      if (
        !player ||
        typeof player.getCurrentTime !== "function" ||
        typeof player.getDuration !== "function"
      ) {
        return;
      }

      try {
        setCurrentTime(player.getCurrentTime() || 0);
        setVideoDuration(player.getDuration() || 0);
      } catch {
        // Ignore temporary player state errors.
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [isYouTube, playing]);

  // Fullscreen listener.
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === playerRef.current);
      setControlsVisible(true);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  // Play video.
  const playVideo = async () => {
    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!player || !youtubeReady) {
        return;
      }

      try {
        if (hasEnded) {
          player.seekTo(0, true);
        }

        player.playVideo();

        setShowPreview(false);
        setHasEnded(false);
        setError(false);
        setControlsVisible(true);

        showControls();
      } catch (playError) {
        console.error("CINPLEX YouTube play error:", playError);
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (!video || !videoUrl) return;

    try {
      if (hasEnded) {
        video.currentTime = 0;
        setCurrentTime(0);
      }

      video.playbackRate = playbackRate;
      video.volume = volume;
      video.muted = muted;

      await video.play();

      setPlaying(true);
      setShowPreview(false);
      setHasEnded(false);
      setError(false);

      showControls();
    } catch (playError) {
      console.error("CINPLEX video play error:", playError);

      setError(true);
      setShowPreview(true);
      setPlaying(false);
    }
  };

  // Play/pause toggle.
  const togglePlay = () => {
    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (
        !player ||
        typeof player.getPlayerState !== "function" ||
        typeof player.playVideo !== "function" ||
        typeof player.pauseVideo !== "function"
      ) {
        return;
      }

      try {
        if (player.getPlayerState() === 1) {
          player.pauseVideo();
        } else {
          player.playVideo();
        }

        showControls();
      } catch (playError) {
        console.error("CINPLEX YouTube playback error:", playError);
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (!video) return;

    if (video.paused) {
      void playVideo();
    } else {
      video.pause();
    }

    showControls();
  };

  // Rewind and forward.
  const skip = (seconds: number) => {
    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!player) return;

      try {
        const nextTime = Math.max(
          0,
          Math.min(player.getCurrentTime() + seconds, player.getDuration())
        );

        player.seekTo(nextTime, true);
        setCurrentTime(nextTime);
        showControls();
      } catch {
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (!video) return;

    video.currentTime = Math.max(
      0,
      Math.min(video.currentTime + seconds, video.duration || 0)
    );

    setCurrentTime(video.currentTime);
    showControls();
  };

  // Progress seeking.
  const seek = (value: number) => {
    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!player) return;

      try {
        player.seekTo(value, true);
        setCurrentTime(value);
        showControls();
      } catch {
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (!video) return;

    video.currentTime = value;
    setCurrentTime(value);
    showControls();
  };

  // Volume.
  const changeVolume = (value: number) => {
    const nextVolume = Math.max(0, Math.min(1, value));

    setVolume(nextVolume);
    setMuted(nextVolume === 0);

    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!player) return;

      try {
        player.setVolume(Math.round(nextVolume * 100));

        if (nextVolume === 0) {
          player.mute();
        } else {
          player.unMute();
        }
      } catch {
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (video) {
      video.volume = nextVolume;
      video.muted = nextVolume === 0;
    }
  };

  // Mute/unmute.
  const toggleMute = () => {
    const nextMuted = !muted;

    setMuted(nextMuted);

    if (isYouTube) {
      const player = youtubePlayerRef.current;

      if (!player) return;

      try {
        if (nextMuted) {
          player.mute();
        } else {
          player.unMute();
          player.setVolume(Math.round(volume * 100));
        }
      } catch {
        setError(true);
      }

      return;
    }

    const video = videoRef.current;

    if (video) {
      video.muted = nextMuted;
    }
  };

  // Fullscreen.
  const toggleFullscreen = async () => {
    const player = playerRef.current;
    const video = videoRef.current;

    if (!player) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      if (player.requestFullscreen) {
        await player.requestFullscreen();
        return;
      }

      const safariVideo = video as
        | (HTMLVideoElement & {
            webkitEnterFullscreen?: () => void;
          })
        | null;

      if (!isYouTube && safariVideo?.webkitEnterFullscreen) {
        safariVideo.webkitEnterFullscreen();
        return;
      }

      setError(true);
    } catch {
      setError(true);
    }
  };

  // Playback speed.
  const changeSpeed = (rate: number) => {
    setPlaybackRate(rate);

    if (isYouTube) {
      youtubePlayerRef.current?.setPlaybackRate(rate);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }

    setSettingsOpen(false);
  };

  // Subtitles for direct video.
  const toggleSubtitles = () => {
    if (isYouTube) return;

    const video = videoRef.current;

    if (!video) return;

    const tracks = video.textTracks;
    const nextEnabled = !subtitlesEnabled;

    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = nextEnabled ? "showing" : "hidden";
    }

    setSubtitlesEnabled(nextEnabled);
  };

  // Picture in picture.
  const togglePictureInPicture = async () => {
    if (isYouTube) return;

    const video = videoRef.current;

    if (!video || !document.pictureInPictureEnabled) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      setError(true);
    }
  };

  // Keyboard controls.
  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;

      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "SELECT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        togglePlay();
      }

      if (event.code === "ArrowLeft") skip(-10);
      if (event.code === "ArrowRight") skip(10);

      if (event.code === "ArrowUp") {
        event.preventDefault();
        changeVolume(Math.min(1, volume + 0.05));
      }

      if (event.code === "ArrowDown") {
        event.preventDefault();
        changeVolume(Math.max(0, volume - 0.05));
      }

      if (event.key.toLowerCase() === "f") {
        void toggleFullscreen();
      }

      showControls();
    };

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, [volume, showControls]);

  const progress = videoDuration
    ? Math.min(100, (currentTime / videoDuration) * 100)
    : 0;

  const displayDuration = videoDuration || (duration ? duration * 60 : 0);

  const showHeader = controlsVisible || !playing || isFullscreen;

  return (
    <div
      ref={playerRef}
      onMouseMove={showControls}
      onMouseLeave={() => {
        if (playing && !showPreview && !isFullscreen) {
          setControlsVisible(false);
          setSettingsOpen(false);
        }
      }}
      onTouchStart={showControls}
      className={`group relative isolate block w-full max-w-none min-w-0 overflow-hidden bg-black text-white ${
        isFullscreen
          ? "fixed inset-0 z-[9999] h-[100dvh] w-screen max-w-none rounded-none"
          : "aspect-video w-full min-h-0 rounded-none border border-white/10 shadow-2xl sm:rounded-xl lg:rounded-2xl"
      }`}
    >
      {!mounted ? (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <CinplexLogo size="large" />
        </div>
      ) : (
        <>
          {/* YOUTUBE PLAYER */}
          {isYouTube && (
            <div className="absolute inset-0 z-10 h-full w-full overflow-hidden bg-black">
              <div
                ref={youtubeMountRef}
                className="absolute inset-0 h-full w-full overflow-hidden"
              />
            </div>
          )}

          {/* DIRECT VIDEO */}
          {!isYouTube && videoUrl && (
            <video
              ref={videoRef}
              src={videoUrl}
              poster={previewUrl || undefined}
              playsInline
              preload="metadata"
              className="absolute inset-0 block h-full w-full bg-black object-contain"
              onLoadedMetadata={(event) => {
                setVideoDuration(event.currentTarget.duration || 0);
              }}
              onTimeUpdate={(event) => {
                setCurrentTime(event.currentTarget.currentTime);
              }}
              onPlay={() => {
                setPlaying(true);
                setShowPreview(false);
                setHasEnded(false);
                setError(false);
              }}
              onPause={() => {
                setPlaying(false);
                setControlsVisible(true);
                void saveWatchProgress();
              }}
              onEnded={() => {
                setPlaying(false);
                setHasEnded(true);
                setShowPreview(true);
                setControlsVisible(true);
                void saveWatchProgress();
              }}
              onError={() => {
                setError(true);
                setPlaying(false);
                setShowPreview(true);
              }}
            />
          )}

          {/* CINPLEX WATERMARK */}
          {videoUrl && (
            <div className="pointer-events-none absolute right-3 top-3 z-20 select-none rounded-md bg-black/40 px-2.5 py-1.5 backdrop-blur-sm sm:right-5 sm:top-5 sm:px-3 sm:py-2">
              <CinplexLogo />
            </div>
          )}

          {/* NO VIDEO */}
          {!videoUrl && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#171717] via-black to-[#101827]">
              <CinplexLogo size="large" />
              <Film size={38} className="text-white/40" />
              <p className="px-4 text-center text-sm text-gray-400">
                No trailer is available for this movie.
              </p>
            </div>
          )}

          {/* CINPLEX PREVIEW */}
          {showPreview && videoUrl && (
            <div className="absolute inset-0 z-20 flex items-center justify-center overflow-hidden bg-black">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`${title} preview`}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#171717] via-black to-[#101827]" />
              )}

              <div className="absolute inset-0 bg-black/45" />

              <div className="absolute left-4 top-4 z-20 sm:left-7 sm:top-6">
                <CinplexLogo size="large" />
              </div>

              <button
                type="button"
                disabled={isYouTube && !youtubeReady}
                onClick={() => void playVideo()}
                aria-label={hasEnded ? "Replay video" : "Play video"}
                className="relative z-20 flex h-16 w-16 items-center justify-center rounded-full border border-[#b64b70]/70 bg-[#b64b70]/20 text-white shadow-[0_0_40px_rgba(182,75,112,0.25)] backdrop-blur-md transition hover:scale-110 hover:bg-[#b64b70]/40 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-20 sm:w-20"
              >
                {hasEnded ? (
                  <RotateCcw size={30} />
                ) : (
                  <Play size={34} fill="currentColor" />
                )}
              </button>

              <span className="absolute bottom-5 z-20 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/80 sm:bottom-8 sm:text-xs">
                {hasEnded
                  ? "Replay"
                  : isYouTube && !youtubeReady
                  ? "Loading trailer..."
                  : isYouTube
                  ? "Watch Trailer"
                  : "Play Movie"}
              </span>
            </div>
          )}

          {/* TOP BAR - DIRECT VIDEO ONLY */}
          {!isYouTube && videoUrl && (
            <div
              className={`absolute left-0 right-0 top-0 z-30 flex items-start justify-between bg-gradient-to-b from-black/90 via-black/40 to-transparent px-3 pb-12 pt-3 transition-opacity duration-300 sm:px-7 sm:pb-16 sm:pt-6 ${
                showHeader ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <div className="flex min-w-0 items-start gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => window.history.back()}
                  aria-label="Go back"
                  className="mt-1 shrink-0 rounded-full p-1.5 transition hover:bg-white/15"
                >
                  <ArrowLeft size={22} />
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="max-w-[48vw] truncate text-sm font-bold sm:max-w-[55vw] sm:text-xl">
                      {title}
                    </h2>

                    <span className="rounded bg-white/20 px-2 py-0.5 text-[9px] font-bold tracking-wider sm:text-[10px]">
                      HD
                    </span>
                  </div>

                  <p className="mt-1 text-[10px] text-white/75 sm:text-sm">
                    {genre || "CINPLEX"}
                    {releaseDate
                      ? ` · ${new Date(releaseDate).getFullYear()}`
                      : ""}
                    {duration ? ` · ${formatTime(duration * 60)}` : ""}
                  </p>
                </div>
              </div>

              <div className="ml-3 shrink-0 drop-shadow-[0_2px_12px_rgba(182,75,112,0.35)]">
                <CinplexLogo size="large" />
              </div>
            </div>
          )}

          {/* ERROR */}
          {error && (
            <div className="absolute left-1/2 top-1/2 z-50 w-[85%] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-red-400/30 bg-black/95 px-5 py-4 text-center text-sm text-red-200">
              Unable to play this video. Check the video URL and try again.
              <button
                type="button"
                onClick={() => setError(false)}
                className="mt-3 block w-full text-xs font-semibold text-white/70 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* CUSTOM CINPLEX CONTROLS */}
          {videoUrl && (
            <div
              className={`absolute bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-black via-black/90 to-transparent px-3 pb-3 pt-12 transition-opacity duration-300 sm:px-7 sm:pb-6 sm:pt-20 ${
                controlsVisible || !playing || showPreview || isFullscreen
                  ? "opacity-100"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-[10px] font-medium text-white sm:mb-3 sm:text-sm">
                <span>
                  {formatTime(currentTime)} / {formatTime(displayDuration)}
                </span>

                <CinplexLogo />
              </div>

              <input
                aria-label="Video progress"
                type="range"
                min={0}
                max={videoDuration || 0}
                step={0.1}
                value={Math.min(currentTime, videoDuration || 0)}
                onChange={(event) => seek(Number(event.target.value))}
                className="mb-3 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/35 accent-pink-500 hover:h-2 sm:mb-4"
                style={{
                  background: `linear-gradient(to right, #b64b70 ${progress}%, rgba(255,255,255,0.35) ${progress}%)`,
                }}
              />

              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3 sm:gap-6">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? "Pause" : "Play"}
                    className="transition hover:text-[#b64b70]"
                  >
                    {playing ? (
                      <Pause size={25} fill="white" />
                    ) : (
                      <Play size={25} fill="white" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(-10)}
                    aria-label="Rewind 10 seconds"
                    className="transition hover:text-[#b64b70]"
                  >
                    <RotateCcw size={20} />
                  </button>

                  <button
                    type="button"
                    onClick={() => skip(10)}
                    aria-label="Forward 10 seconds"
                    className="transition hover:text-[#b64b70]"
                  >
                    <RotateCw size={20} />
                  </button>

                  <div className="hidden items-center gap-2 sm:flex">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={muted ? "Unmute" : "Mute"}
                      className="transition hover:text-[#b64b70]"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX size={22} />
                      ) : (
                        <Volume2 size={22} />
                      )}
                    </button>

                    <input
                      aria-label="Volume"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={muted ? 0 : volume}
                      onChange={(event) =>
                        changeVolume(Number(event.target.value))
                      }
                      className="h-1 w-24 cursor-pointer accent-[#b64b70]"
                    />
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3 sm:gap-6">
                  {!isYouTube && (
                    <button
                      type="button"
                      onClick={toggleSubtitles}
                      aria-label="Toggle subtitles"
                      title="Subtitles"
                      className={
                        subtitlesEnabled
                          ? "text-[#b64b70]"
                          : "transition hover:text-gray-300"
                      }
                    >
                      <Subtitles size={21} />
                    </button>
                  )}

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen((open) => !open)}
                      aria-label="Playback settings"
                      title="Settings"
                      className="transition hover:text-[#b64b70]"
                    >
                      <Settings size={22} />
                    </button>

                    {settingsOpen && (
                      <div className="absolute bottom-10 right-0 z-50 w-40 rounded-xl border border-[#b64b70]/30 bg-[#101014] p-3 shadow-2xl">
                        <p className="mb-2 text-[10px] font-bold tracking-widest text-gray-400">
                          PLAYBACK SPEED
                        </p>

                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => changeSpeed(rate)}
                            className={`block w-full rounded-md px-2 py-1.5 text-left text-sm transition hover:bg-[#b64b70]/15 ${
                              playbackRate === rate
                                ? "font-bold text-[#b64b70]"
                                : "text-white"
                            }`}
                          >
                            {rate === 1 ? "Normal" : `${rate}x`}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isYouTube && (
                    <button
                      type="button"
                      onClick={() => void togglePictureInPicture()}
                      aria-label="Picture in picture"
                      title="Picture in picture"
                      className="hidden transition hover:text-gray-300 sm:block"
                    >
                      <PictureInPicture2 size={21} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                    title="Fullscreen"
                    className="transition hover:text-[#b64b70]"
                  >
                    {isFullscreen ? (
                      <Minimize size={22} />
                    ) : (
                      <Maximize size={22} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* EXIT FULLSCREEN */}
          {isFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label="Exit fullscreen"
              className="absolute right-3 top-3 z-[110] rounded-full bg-black/75 p-2.5 text-white transition hover:bg-[#b64b70] sm:right-5 sm:top-5"
            >
              <X size={22} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
