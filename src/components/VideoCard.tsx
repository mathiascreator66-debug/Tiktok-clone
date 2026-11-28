"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageCircle,
  Share2,
  Repeat2,
  Volume2,
  VolumeX,
  Music2,
  Bookmark,
  Gift,
  Play,
} from "lucide-react";
import Avatar from "./Avatar";
import VerifiedBadge from "./VerifiedBadge";
import CommentPanel from "./CommentPanel";
import Toast from "./Toast";
import VideoOwnerMenu from "./VideoOwnerMenu";
import ShareSheet from "./ShareSheet";
import GiftSheet from "./GiftSheet";
import type { FeedVideo } from "@/lib/types";
import { soundLabel } from "@/lib/sounds";
import { formatCount } from "@/lib/format";
import type { PlaybackRate } from "@/lib/limits";
import { LinkifiedText } from "@/lib/linkify";
import { applyMediaGain } from "@/lib/media-edit";
import { isAudioUnlocked, unlockAudioWithSound, subscribeAudioUnlock, FORCE_SOUND_EVENT } from "@/lib/audio-unlock";
import VideoMediaOverlays from "./VideoMediaOverlays";
import PlaylistPicker from "./PlaylistPicker";
import { reuseSoundNavigate } from "@/lib/download-video";
import { getDataSaver, translateBestEffort } from "@/lib/preferences";


/** True when gallery sound is the same asset as the video (would duplicate the track). */
function isSameMediaUrl(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const norm = (u: string) => {
    try {
      const url = u.startsWith("http") ? new URL(u) : new URL(u, "http://local");
      return decodeURIComponent(url.pathname).replace(/\/+$/, "");
    } catch {
      return u.split("?")[0].replace(/\/+$/, "");
    }
  };
  return norm(a) === norm(b);
}

type WatchSource = "pour_toi" | "profil" | "recherche" | "abonnements" | "autre";

type Props = {
  video: FeedVideo;
  isActive: boolean;
  isLoggedIn: boolean;
  hasInteracted: boolean;
  onInteract: () => void;
  onDeleted?: () => void;
  onHide?: (videoId: string) => void;
  /** Trafic analytics : pour_toi | profil | recherche | abonnements | autre */
  watchSource?: WatchSource;
  /**
   * Media loading policy from the feed window:
   * - auto: current slide (preload + src attached)
   * - metadata: next/prev neighbor
   * - none: attached but browser should not fetch (or we omit src entirely)
   */
  preloadMedia?: "auto" | "metadata" | "none";
};

export default function VideoCard({
  video,
  isActive,
  isLoggedIn,
  hasInteracted,
  onInteract,
  onDeleted,
  onHide,
  watchSource = "pour_toi",
  preloadMedia = "metadata",
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [liked, setLiked] = useState(video.likedByMe);
  const [likeCount, setLikeCount] = useState(video.likeCount);
  const [commentCount, setCommentCount] = useState(video.commentCount);
  const [reposted, setReposted] = useState(video.repostedByMe);
  const [repostCount, setRepostCount] = useState(video.repostCount);
  const [bookmarked, setBookmarked] = useState(video.bookmarkedByMe);
  const [bookmarkCount, setBookmarkCount] = useState(video.bookmarkCount);
  const [caption, setCaption] = useState(video.caption);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [boostedUntil, setBoostedUntil] = useState(video.boostedUntil);
  const [aiGenerated, setAiGenerated] = useState(Boolean(video.isAiGenerated));
  const [premiumOnly, setPremiumOnly] = useState(Boolean(video.isPremiumSubscribersOnly));
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  /** Browser blocked unmuted autoplay until a feed gesture (scroll/tap) unlocks audio. */
  const [needsSoundGesture, setNeedsSoundGesture] = useState(false);
  const [liking, setLiking] = useState(false);
  const [reposting, setReposting] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1);
  const [currentMs, setCurrentMs] = useState(0);
  const [showCaptions, setShowCaptions] = useState(true);
  const [translated, setTranslated] = useState(false);
  const lastTapRef = useRef(0);
  const muteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const likingRef = useRef(false);
  const watchSentRef = useRef(false);
  const watchEventIdRef = useRef<string | null>(null);
  const maxWatchMsRef = useRef(0);
  const watchSourceRef = useRef(watchSource);
  watchSourceRef.current = watchSource;
  const currentMsRef = useRef(0);

  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;
  /** Gallery sound only when it is a distinct asset (avoid double track). */
  const useGallerySound =
    Boolean(video.soundUrl) && !isSameMediaUrl(video.soundUrl, video.videoUrl);

  /** Start/unmute video + gallery audio in the SAME call (no late sound attach). */
  const playPairRef = useRef<(unmuted: boolean) => Promise<void>>(async () => {});
  playPairRef.current = async (unmuted: boolean) => {
    const el = videoRef.current;
    if (!el) return;
    // Never start audio on an inactive (neighbor) card — prevents double feed audio.
    if (!isActiveRef.current) {
      el.pause();
      el.muted = true;
      audioRef.current?.pause();
      return;
    }
    applyMediaGain(el, video.originalVolume ?? 1);
    el.muted = !unmuted;
    const audio = audioRef.current;
    const playVid = el.play();
    if (audio && useGallerySound) {
      if (unmuted) {
        const trimStart = (video.soundTrimStartMs || 0) / 1000;
        const trimEnd =
          video.soundTrimEndMs != null ? video.soundTrimEndMs / 1000 : null;
        const offset = Math.max(0, el.currentTime - (video.videoTrimStartMs || 0) / 1000);
        const target = trimStart + offset;
        if (trimEnd != null && target >= trimEnd) {
          audio.pause();
        } else {
          if (Math.abs(audio.currentTime - target) > 0.25) {
            try {
              audio.currentTime = target;
            } catch {
              /* ignore */
            }
          }
          applyMediaGain(audio, video.soundVolume ?? 1);
          void audio.play().catch(() => {});
        }
      } else {
        audio.pause();
      }
    } else {
      audio?.pause();
    }
    if (playVid) {
      await playVid;
    }
  };

  // Unmute + play WITH sound inside the user-gesture stack (TikTok-like)
  useEffect(() => {
    const forceSound = () => {
      if (!isActive) {
        // Neighbors must stay silent: pause + mute, never flip muted→play.
        setNeedsSoundGesture(false);
        const el = videoRef.current;
        if (el) {
          el.pause();
          el.muted = true;
        }
        audioRef.current?.pause();
        return;
      }
      void playPairRef.current(true)
        .then(() => {
          setNeedsSoundGesture(false);
          setMuted(false);
        })
        .catch(() => {
          /* NotAllowed / Abort — keep current picture; next activation retries */
        });
    };
    const sync = () => {
      if (!isAudioUnlocked() && !hasInteracted) return;
      forceSound();
    };
    sync();
    window.addEventListener(FORCE_SOUND_EVENT, forceSound);
    const unsub = subscribeAudioUnlock(sync);
    return () => {
      window.removeEventListener(FORCE_SOUND_EVENT, forceSound);
      unsub();
    };
  }, [hasInteracted, isActive]);

  const videoTrimStartSec = (video.videoTrimStartMs || 0) / 1000;
  const videoTrimEndSec =
    video.videoTrimEndMs != null ? video.videoTrimEndMs / 1000 : null;

  // Prefer unmuted autoplay. Browsers block unmuted autoplay without a prior
  // user gesture — on NotAllowedError fall back to muted play IMMEDIATELY so
  // the video never sits frozen. Do NOT depend on needsSoundGesture here: that
  // state flip used to re-enter this effect and AbortError-loop with muted play.
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
    applyMediaGain(el, video.originalVolume ?? 1);

    if (isActive && !commentsOpen && !shareOpen && !giftOpen && !paused) {
      const start = videoTrimStartSec;
      if (el.currentTime < start || (videoTrimEndSec != null && el.currentTime >= videoTrimEndSec)) {
        el.currentTime = start;
      }

      const audioReady = hasInteracted || isAudioUnlocked();
      const userMuted = mutedRef.current;

      if (userMuted) {
        void playPairRef.current(false).catch(() => {});
        return;
      }

      if (audioReady) {
        // Same path as FORCE_SOUND: unmute video + gallery audio together.
        void playPairRef.current(true)
          .then(() => setNeedsSoundGesture(false))
          .catch((err: unknown) => {
            const name =
              err && typeof err === "object" && "name" in err
                ? String((err as { name: string }).name)
                : "";
            // AbortError = a newer play() won (e.g. FORCE_SOUND) — do not mute-fallback.
            if (name === "AbortError") return;
            // Autoplay policy / NotAllowedError: one retry then muted picture.
            void playPairRef.current(true)
              .then(() => setNeedsSoundGesture(false))
              .catch((err2: unknown) => {
                const n2 =
                  err2 && typeof err2 === "object" && "name" in err2
                    ? String((err2 as { name: string }).name)
                    : "";
                if (n2 === "AbortError") return;
                setNeedsSoundGesture(true);
                void playPairRef.current(false).catch(() => {});
              });
          });
        return;
      }

      // Cold start: muted picture now; first gesture unmutes both with zero delay.
      setNeedsSoundGesture(true);
      void playPairRef.current(false).catch(() => {});
    } else if (!isActive) {
      el.pause();
      el.muted = true;
      audioRef.current?.pause();
      setPaused(false);
    } else {
      el.pause();
      audioRef.current?.pause();
    }
  }, [
    isActive,
    commentsOpen,
    shareOpen,
    giftOpen,
    playbackRate,
    paused,
    hasInteracted,
    // intentionally NOT needsSoundGesture / muted — those must not re-trigger play()
    video.originalVolume,
    videoTrimStartSec,
    videoTrimEndSec,
    video.soundUrl,
  ]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    // Explicit user mute vs unlocked sound. Inactive cards must never play.
    if (!isActive || muted) {
      if (!isActive) {
        el.pause();
      }
      el.muted = true;
      audioRef.current?.pause();
      applyMediaGain(el, video.originalVolume ?? 1);
      return;
    }
    // Active + unmuted after gesture: sync mute flag only when already playing
    // to avoid a second play() racing FORCE_SOUND / isActive effect.
    if (hasInteracted || isAudioUnlocked()) {
      if (el.paused || el.muted) {
        void playPairRef.current(true).catch(() => {});
      } else {
        el.muted = false;
      }
    }
    applyMediaGain(el, video.originalVolume ?? 1);
  }, [muted, hasInteracted, isActive, video.originalVolume]);

  // Play attached gallery audio mixed with original; pause when inactive / muted
  useEffect(() => {
    const audio = audioRef.current;
    const vid = videoRef.current;
    if (!audio || !useGallerySound) {
      audio?.pause();
      return;
    }
    const trimStart = (video.soundTrimStartMs || 0) / 1000;
    const trimEnd =
      video.soundTrimEndMs != null ? video.soundTrimEndMs / 1000 : null;
    applyMediaGain(audio, video.soundVolume ?? 1);
    const canHear =
      !muted && (hasInteracted || isAudioUnlocked()) && isActive && !paused;
    if (
      isActive &&
      !commentsOpen &&
      !shareOpen &&
      !giftOpen &&
      !paused &&
      canHear
    ) {
      const offset = vid
        ? Math.max(0, vid.currentTime - videoTrimStartSec)
        : 0;
      const target = trimStart + offset;
      if (trimEnd != null && target >= trimEnd) {
        audio.pause();
        return;
      }
      if (Math.abs(audio.currentTime - target) > 0.35) {
        audio.currentTime = target;
      }
      // Keep in lockstep with video; primary start is playPair (same play() path).
      if (vid && !vid.paused && !vid.muted) {
        void audio.play().catch(() => {});
      }
    } else {
      audio.pause();
    }
  }, [
    isActive,
    commentsOpen,
    shareOpen,
    giftOpen,
    paused,
    muted,
    needsSoundGesture,
    hasInteracted,
    useGallerySound,
    video.soundUrl,
    video.soundVolume,
    video.soundTrimStartMs,
    video.soundTrimEndMs,
    videoTrimStartSec,
  ]);

  // Analytics: record watch + progress (logged-in upsert / anonymous create)
  useEffect(() => {
    if (!isActive) return;

    function sendWatch(payload: {
      watchMs?: number;
      completed?: boolean;
      progressPct?: number;
    }) {
      const body: Record<string, unknown> = {
        source: watchSourceRef.current,
        ...payload,
      };
      if (watchEventIdRef.current) body.eventId = watchEventIdRef.current;
      return fetch(`/api/videos/${video.id}/watch`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
        .then(async (res) => {
          if (!res.ok) return;
          try {
            const data = await res.json();
            if (data.eventId) watchEventIdRef.current = data.eventId;
          } catch {
            /* ignore */
          }
        })
        .catch(() => {});
    }

    const startTimer = setTimeout(() => {
      if (watchSentRef.current) return;
      watchSentRef.current = true;
      const el = videoRef.current;
      const watchMs = el
        ? Math.max(
            maxWatchMsRef.current,
            Math.round(
              Math.max(0, el.currentTime - videoTrimStartSec) * 1000
            )
          )
        : maxWatchMsRef.current;
      maxWatchMsRef.current = watchMs;
      void sendWatch({ watchMs });
    }, 2000);

    const onTime = () => {
      const el = videoRef.current;
      if (!el) return;
      const ms = Math.round(
        Math.max(0, el.currentTime - videoTrimStartSec) * 1000
      );
      if (ms > maxWatchMsRef.current) maxWatchMsRef.current = ms;
    };
    const el = videoRef.current;
    el?.addEventListener("timeupdate", onTime);

    return () => {
      clearTimeout(startTimer);
      el?.removeEventListener("timeupdate", onTime);
      if (watchSentRef.current || maxWatchMsRef.current > 0) {
        const watchMs = maxWatchMsRef.current;
        const durMs =
          videoTrimEndSec != null
            ? Math.max(0, (videoTrimEndSec - videoTrimStartSec) * 1000)
            : el?.duration && Number.isFinite(el.duration)
              ? Math.max(0, (el.duration - videoTrimStartSec) * 1000)
              : null;
        const progressPct =
          durMs && durMs > 0
            ? Math.min(100, Math.round((watchMs / durMs) * 100))
            : undefined;
        const completed = progressPct != null ? progressPct >= 95 : false;
        void sendWatch({ watchMs, progressPct, completed });
      }
    };
  }, [isActive, video.id, videoTrimStartSec, videoTrimEndSec]);

  // Reset per-video watch session when sliding to another card
  useEffect(() => {
    if (!isActive) {
      watchSentRef.current = false;
      watchEventIdRef.current = null;
      maxWatchMsRef.current = 0;
    }
  }, [isActive, video.id]);

  async function doLike(forceLike = false) {
    if (!isLoggedIn) {
      window.location.href = "/connexion";
      return;
    }
    if (likingRef.current) return;
    if (forceLike && liked) return;

    likingRef.current = true;
    setLiking(true);
    const prevLiked = liked;
    const prevCount = likeCount;
    const nextLiked = forceLike ? true : !liked;
    setLiked(nextLiked);
    setLikeCount(
      forceLike
        ? liked
          ? likeCount
          : likeCount + 1
        : liked
          ? likeCount - 1
          : likeCount + 1
    );
    try {
      if (forceLike && prevLiked) {
        return;
      }
      const res = await fetch(`/api/videos/${video.id}/like`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setLiked(prevLiked);
        setLikeCount(prevCount);
        return;
      }
      if (forceLike && !data.liked) {
        const res2 = await fetch(`/api/videos/${video.id}/like`, {
          method: "POST",
          credentials: "include",
        });
        const data2 = await res2.json();
        if (res2.ok) {
          setLiked(data2.liked);
          setLikeCount(data2.likeCount);
        }
        return;
      }
      setLiked(data.liked);
      setLikeCount(data.likeCount);
    } catch {
      setLiked(prevLiked);
      setLikeCount(prevCount);
    } finally {
      likingRef.current = false;
      setLiking(false);
    }
  }

  async function toggleLike(e: React.MouseEvent) {
    e.stopPropagation();
    await doLike(false);
  }

  function showHeartBurst() {
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 800);
  }

  async function toggleRepost(e: React.MouseEvent) {
    e.stopPropagation();
    if (!isLoggedIn) {
      window.location.href = "/connexion";
      return;
    }
    if (reposting) return;
    setReposting(true);
    const prev = reposted;
    const prevCount = repostCount;
    const next = !reposted;
    setReposted(next);
    setRepostCount(next ? repostCount + 1 : Math.max(0, repostCount - 1));
    try {
      const res = await fetch(`/api/videos/${video.id}/repost`, {
        method: next ? "POST" : "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setReposted(prev);
        setRepostCount(prevCount);
        setToast(data.error || "Erreur");
        return;
      }
      setReposted(data.reposted);
      setRepostCount(data.repostCount);
      setToast(data.reposted ? "Republié dans ton fil" : "Republication retirée");
    } catch {
      setReposted(prev);
      setRepostCount(prevCount);
    } finally {
      setReposting(false);
    }
  }

  async function toggleBookmark() {
    if (!isLoggedIn) {
      window.location.href = "/connexion";
      return;
    }
    if (bookmarking) return;
    setBookmarking(true);
    const prev = bookmarked;
    const prevCount = bookmarkCount;
    const next = !bookmarked;
    setBookmarked(next);
    setBookmarkCount(next ? bookmarkCount + 1 : Math.max(0, bookmarkCount - 1));
    try {
      const res = await fetch(`/api/videos/${video.id}/bookmark`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        setBookmarked(prev);
        setBookmarkCount(prevCount);
        setToast(data.error || "Erreur");
        return;
      }
      setBookmarked(data.bookmarked);
      setBookmarkCount(data.bookmarkCount);
      setToast(data.bookmarked ? "Enregistré" : "Retiré des favoris");
    } catch {
      setBookmarked(prev);
      setBookmarkCount(prevCount);
    } finally {
      setBookmarking(false);
    }
  }

  async function copyLink() {
    const url = `${window.location.origin}/?v=${video.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast("Lien copié");
    } catch {
      setToast("Impossible de copier le lien");
    }
  }

  async function hideVideo() {
    setHidden(true);
    onHide?.(video.id);
    if (isLoggedIn) {
      try {
        await fetch(`/api/videos/${video.id}/not-interested`, {
          method: "POST",
          credentials: "include",
        });
      } catch {
        /* ignore */
      }
    }
    setToast("Vidéo masquée");
  }

  async function reportVideo(reason: string) {
    const res = await fetch(`/api/videos/${video.id}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ reason }),
    });
    if (res.ok) setToast("Signalement envoyé");
    else setToast("Impossible de signaler");
  }

  function unlockSound() {
    // unlockAudioWithSound → FORCE_SOUND plays the active card only (one path).
    unlockAudioWithSound();
    onInteract();
    setNeedsSoundGesture(false);
    setMuted(false);
  }

  function toggleMute(e?: React.MouseEvent) {
    e?.stopPropagation();
    onInteract();
    if (needsSoundGesture || muted) {
      unlockSound();
      return;
    }
    setMuted(true);
  }

  function handleTap() {
    if (commentsOpen || shareOpen) return;
    const now = Date.now();
    const delta = now - lastTapRef.current;
    lastTapRef.current = now;

    if (delta < 280 && delta > 0) {
      if (muteTimerRef.current) {
        clearTimeout(muteTimerRef.current);
        muteTimerRef.current = null;
      }
      showHeartBurst();
      void doLike(true);
      onInteract();
      return;
    }

    if (muteTimerRef.current) clearTimeout(muteTimerRef.current);
    muteTimerRef.current = setTimeout(() => {
      muteTimerRef.current = null;
      const needsUnlock =
        needsSoundGesture || !(hasInteracted || isAudioUnlocked());
      // Unlock as side-effect of the gesture (same call stack after timeout —
      // feed scroller also unlocks on pointerdown/scroll).
      // One play path: FORCE_SOUND (via unlock) unmutes the active card only.
      unlockAudioWithSound();
      onInteract();
      setNeedsSoundGesture(false);
      setMuted(false);
      if (needsUnlock) {
        // First sound unlock: keep playing with audio — do NOT pause.
        setPaused(false);
        return;
      }
      // Subsequent taps: TikTok-style pause / play only
      setPaused((p) => !p);
    }, 280);
  }

  if (hidden) return null;


  return (
    <div className="force-dark relative h-[100dvh] w-full snap-start snap-always flex items-center justify-center bg-black text-white overflow-hidden">
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.coverUrl || undefined}
        className="absolute inset-0 w-full h-full object-cover"
        loop={videoTrimEndSec == null && videoTrimStartSec <= 0}
        playsInline
        muted={muted || !isActive || !(hasInteracted || isAudioUnlocked())}
        onClick={handleTap}
        preload={isActive ? "auto" : preloadMedia}
        onTimeUpdate={() => {
          const a = audioRef.current;
          const v = videoRef.current;
          if (!v) return;
          const ms = Math.round(v.currentTime * 1000);
          if (Math.abs(ms - currentMsRef.current) >= 80) {
            currentMsRef.current = ms;
            setCurrentMs(ms);
          }
          // Respect video trim window
          if (v.currentTime < videoTrimStartSec) {
            v.currentTime = videoTrimStartSec;
          }
          if (videoTrimEndSec != null && v.currentTime >= videoTrimEndSec - 0.05) {
            v.currentTime = videoTrimStartSec;
            if (a && video.soundUrl) {
              a.currentTime = (video.soundTrimStartMs || 0) / 1000;
            }
          }
          if (!a || !video.soundUrl) return;
          const trimStart = (video.soundTrimStartMs || 0) / 1000;
          const trimEnd =
            video.soundTrimEndMs != null ? video.soundTrimEndMs / 1000 : null;
          const offset = Math.max(0, v.currentTime - videoTrimStartSec);
          const target = trimStart + offset;
          if (trimEnd != null && target >= trimEnd) {
            a.pause();
            return;
          }
          if (Math.abs(a.currentTime - target) > 0.35) {
            a.currentTime = target;
          }
        }}
        onEnded={() => {
          const v = videoRef.current;
          if (v && (videoTrimStartSec > 0 || videoTrimEndSec != null)) {
            v.currentTime = videoTrimStartSec;
            v.play().catch(() => {});
          }
          audioRef.current?.pause();
        }}
        onPlay={() => {
          const a = audioRef.current;
          if (!a || !useGallerySound) return;
          if (!isActiveRef.current) {
            a.pause();
            return;
          }
          if (mutedRef.current) return;
          if (!(hasInteracted || isAudioUnlocked())) return;
          applyMediaGain(a, video.soundVolume ?? 1);
          void a.play().catch(() => {});
        }}
        onPause={() => {
          audioRef.current?.pause();
        }}
      />
      {useGallerySound ? (
        <audio
          ref={audioRef}
          src={video.soundUrl!}
          preload={
            typeof window !== "undefined" && getDataSaver()
              ? "metadata"
              : isActive || preloadMedia === "auto"
                ? "auto"
                : "metadata"
          }
        />
      ) : null}

      <VideoMediaOverlays
        overlays={video.textOverlays || []}
        captions={video.captions || []}
        currentMs={currentMs}
        showCaptions={showCaptions}
      />

      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/70 via-transparent to-black/20" />

      {heartBurst && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <Heart
            size={96}
            className="fill-[#fe2c55] text-[#fe2c55] drop-shadow-lg animate-ping"
            style={{ animationDuration: "0.6s", animationIterationCount: 1 }}
          />
          <Heart
            size={88}
            className="absolute fill-[#fe2c55] text-[#fe2c55] drop-shadow-2xl scale-100 opacity-90"
            style={{
              animation: "afrivoix-heart-pop 0.7s ease-out forwards",
            }}
          />
        </div>
      )}

      <div className="absolute right-3 bottom-28 md:bottom-24 flex flex-col items-center gap-3.5 z-20 text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.85)]">
        <Link href={`/profil/${video.user.username}`} className="mb-1">
          <Avatar
            username={video.user.username}
            avatarUrl={video.user.avatarUrl}
            size={48}
            isPro={Boolean(video.user.isPro)}
          />
        </Link>

        <button
          type="button"
          onClick={toggleLike}
          disabled={liking}
          className="flex flex-col items-center gap-1 group"
          aria-label="J'aime"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
            <Heart
              size={28}
              className={liked ? "fill-[#fe2c55] text-[#fe2c55] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" : "text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"}
            />
          </div>
          <span className="text-xs font-semibold">{formatCount(likeCount)}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setCommentsOpen(true);
          }}
          className="flex flex-col items-center gap-1 group"
          aria-label="Commentaires"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
            <MessageCircle size={28} className="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
          </div>
          <span className="text-xs font-semibold">{formatCount(commentCount)}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void toggleBookmark();
          }}
          disabled={bookmarking}
          className="flex flex-col items-center gap-1 group"
          aria-label="Enregistrer"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
            <Bookmark
              size={26}
              className={
                bookmarked
                  ? "fill-yellow-400 text-yellow-400 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                  : "text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
              }
            />
          </div>
          <span className="text-xs font-semibold">
            {bookmarkCount > 0 ? formatCount(bookmarkCount) : "Enreg."}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleRepost}
          className="flex flex-col items-center gap-1 group"
          aria-label="Republier"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
            <Repeat2
              size={26}
              className={reposted ? "text-[#25f4ee] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" : "text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"}
            />
          </div>
          <span className="text-xs font-semibold">
            {repostCount > 0 ? formatCount(repostCount) : "Republier"}
          </span>
        </button>


        {!video.isOwner && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!isLoggedIn) {
                window.location.href = "/connexion";
                return;
              }
              setGiftOpen(true);
            }}
            className="flex flex-col items-center gap-1 group"
            aria-label="Cadeau"
          >
            <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
              <Gift size={26} className="text-[#d4af37] drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
            </div>
            <span className="text-xs font-semibold">Cadeau</span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShareOpen(true);
          }}
          className="flex flex-col items-center gap-1 group"
          aria-label="Partager"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur flex items-center justify-center group-active:scale-90 transition">
            <Share2 size={26} className="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
          </div>
          <span className="text-xs font-semibold">Partager</span>
        </button>

        {video.isOwner && (
          <VideoOwnerMenu
            videoId={video.id}
            caption={caption}
            pinned={video.pinned}
            boostedUntil={boostedUntil}
            isAiGenerated={aiGenerated}
            isPremiumSubscribersOnly={premiumOnly}
            onCaptionUpdated={setCaption}
            onBoosted={setBoostedUntil}
            onAiGenerated={setAiGenerated}
            onPremiumOnly={setPremiumOnly}
            onDeleted={() => {
              setHidden(true);
              onDeleted?.();
            }}
          />
        )}
      </div>

      <div className="absolute left-0 right-16 bottom-16 md:bottom-20 px-4 z-20 pointer-events-none">
        {video.repost && (
          <p className="text-xs text-white/60 mb-1 flex items-center gap-1 pointer-events-auto">
            <Repeat2 size={12} className="text-[#25f4ee]" />
            Republie{" "}
            <Link
              href={`/profil/${video.repost.user.username}`}
              className="font-semibold hover:underline text-white/80"
            >
              @{video.repost.user.username}
            </Link>
          </p>
        )}
        <Link
          href={`/profil/${video.user.username}`}
          className="font-bold text-base pointer-events-auto hover:underline"
        >
          @{video.user.username}
          {(video.user.isVerified || video.user.isPro) && (
            <VerifiedBadge size={15} className="ml-1 align-middle inline-flex" />
          )}
          {video.user.displayName &&
            video.user.displayName !== video.user.username && (
              <span className="font-normal text-white/50 text-sm ml-1.5">
                {video.user.displayName}
              </span>
            )}
        </Link>
        {boostedUntil && new Date(boostedUntil).getTime() > Date.now() && (
          <span className="inline-block mb-1 text-[10px] font-semibold uppercase tracking-wide bg-amber-400/90 text-black px-1.5 py-0.5 rounded pointer-events-auto">
            Boosté
          </span>
        )}
        <p className="text-sm mt-1 text-white/90 line-clamp-3 pointer-events-auto">
          <LinkifiedText
            text={translated ? translateBestEffort(caption, "en") : caption}
          />
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTranslated((v) => !v);
          }}
          className="mt-1 text-[10px] text-[#25f4ee]/80 pointer-events-auto"
        >
          {translated ? "Voir l’original" : "Traduire"}
        </button>
        <div className="mt-2 flex items-center gap-2 text-xs text-white/70 min-w-0">
          <Music2 size={12} className="shrink-0 opacity-80" />
          <span className="truncate">
            {soundLabel(video.soundName, video.user.username)}
          </span>
          {video.soundUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reuseSoundNavigate({
                  soundUrl: video.soundUrl!,
                  soundName: video.soundName,
                  soundVolume: video.soundVolume,
                });
              }}
              className="shrink-0 pointer-events-auto px-2 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-semibold whitespace-nowrap"
            >
              Utiliser ce son
            </button>
          )}
        </div>
        {playbackRate !== 1 && (
          <p className="mt-1 text-[11px] text-white/50">{playbackRate}×</p>
        )}
      </div>

      {paused && isActive && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="w-20 h-20 rounded-full bg-black/45 ring-2 ring-white/40 flex items-center justify-center shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
            <Play
              size={40}
              className="text-white fill-white ml-1 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
              aria-hidden
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={toggleMute}
        className="absolute top-4 right-4 md:top-16 z-20 p-2 rounded-full bg-black/40 text-white"
        aria-label={muted || (needsSoundGesture && !hasInteracted) ? "Activer le son" : "Couper le son"}
      >
        {muted || (needsSoundGesture && !hasInteracted && !isAudioUnlocked()) ? (
          <VolumeX size={18} className="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
        ) : (
          <Volume2 size={18} className="text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" />
        )}
      </button>
      {(video.captions?.length ?? 0) > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShowCaptions((s) => !s);
          }}
          className="absolute top-16 right-3 z-20 w-9 h-9 rounded-full bg-black/40 backdrop-blur flex items-center justify-center text-[10px] font-bold"
          aria-label={showCaptions ? "Masquer les sous-titres" : "Afficher les sous-titres"}
        >
          {showCaptions ? "CC" : "cc"}
        </button>
      )}


      <CommentPanel
        videoId={video.id}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCommentAdded={() => setCommentCount((c) => c + 1)}
        isLoggedIn={isLoggedIn}
      />

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        caption={caption}
        videoId={video.id}
        isLoggedIn={isLoggedIn}
        bookmarked={bookmarked}
        playbackRate={playbackRate}
        allowDownload={video.allowDownload !== false}
        soundUrl={video.soundUrl}
        soundName={video.soundName}
        soundVolume={video.soundVolume}
        onCopyLink={copyLink}
        onToggleBookmark={toggleBookmark}
        onNotInterested={hideVideo}
        onReport={reportVideo}
        onPlaybackRate={setPlaybackRate}
        onUseSound={
          video.soundUrl
            ? () =>
                reuseSoundNavigate({
                  soundUrl: video.soundUrl!,
                  soundName: video.soundName,
                  soundVolume: video.soundVolume,
                })
            : undefined
        }
        onAddToPlaylist={
          isLoggedIn ? () => setPlaylistOpen(true) : undefined
        }
      />

      <PlaylistPicker
        open={playlistOpen}
        onClose={() => setPlaylistOpen(false)}
        videoId={video.id}
        onDone={(msg) => setToast(msg)}
      />


      {(aiGenerated || (premiumOnly && !video.isCreatorSubscriber && !video.isOwner)) && (
        <div className="absolute top-14 left-3 z-20 flex flex-col gap-1.5 pointer-events-none">
          {aiGenerated && (
            <span className="inline-flex items-center rounded-md bg-black/65 border border-white/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white/90">
              Contenu IA
            </span>
          )}
          {premiumOnly && !video.isCreatorSubscriber && !video.isOwner && (
            <span className="inline-flex items-center rounded-md bg-amber-500/90 px-2 py-0.5 text-[10px] font-semibold text-black">
              Premium abonnés
            </span>
          )}
        </div>
      )}

      {premiumOnly && !video.isCreatorSubscriber && !video.isOwner && (
        <div className="absolute inset-0 z-[25] flex flex-col items-center justify-center bg-black/70 backdrop-blur-md px-6 text-center">
          <p className="font-bold text-lg mb-1">Contenu Premium</p>
          <p className="text-sm text-white/70 mb-3">
            Réservé aux abonnés Premium de @{video.user.username}
            <span className="block text-[11px] text-white/45 mt-1">
              ≠ badge certifié ≠ AfriVoix Pro
            </span>
          </p>
          <a
            href={`/profil/${video.user.username}`}
            className="bg-[#fe2c55] px-4 py-2 rounded-full text-sm font-semibold"
          >
            Voir l&apos;abonnement
          </a>
        </div>
      )}

      <GiftSheet
        open={giftOpen}
        onClose={() => setGiftOpen(false)}
        toUsername={video.user.username}
        videoId={video.id}
        isLoggedIn={isLoggedIn}
        onGifted={(g) => setToast(`${g.emoji} ${g.label} envoyé (démo)`)}
      />

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <style
        dangerouslySetInnerHTML={{
          __html: `@keyframes afrivoix-heart-pop{0%{transform:scale(.3);opacity:0}40%{transform:scale(1.15);opacity:1}70%{transform:scale(1);opacity:1}100%{transform:scale(1.4);opacity:0}}`,
        }}
      />
    </div>
  );
}
