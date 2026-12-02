import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type Hls from "hls.js";
import {
  LiveTvContext,
  useLiveTv,
  type LiveTvMode,
  type LiveTvState,
  type LiveTvStatus,
} from "../../context/live-tv-context";
import type { LiveChannel } from "../../lib/live-tv";
import { MiniPlayer } from "./mini-player";
import "./live-tv.css";

type Session = { channel: LiveChannel; feedId: string; attempt: number };

const createVideo = () => {
  const video = document.createElement("video");
  video.className = "live-tv-video";
  video.controls = true;
  video.playsInline = true;
  video.preload = "none";
  return video;
};

// One video element for the whole app, created on first use. It lives outside React state
// because hls.js and the player surfaces mutate and move it.
let sharedVideo: HTMLVideoElement | undefined;
const getSharedVideo = () => (sharedVideo ??= createVideo());

/**
 * Owns the one live TV stream for the whole app, so it survives route changes. The video
 * element is created once and moved between player surfaces with appendChild. A move within
 * one task doesn't pause the element or detach hls.js, so popping out doesn't rebuffer.
 * When no surface shows it, the element waits in a hidden parking node that stays in the document.
 */
export const LiveTvProvider = ({ children }: { children: ReactNode }) => {
  const video = getSharedVideo();
  const parkingRef = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<LiveTvMode>("off");
  const [status, setStatus] = useState<LiveTvStatus>("idle");
  const modeRef = useRef(mode);
  useLayoutEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const channel = session?.channel ?? null;
  const feed = channel ? (channel.feeds.find((f) => f.id === session?.feedId) ?? channel.feeds[0]) : null;
  const url = feed?.url;
  const attempt = session?.attempt ?? 0;

  const park = useCallback(() => parkingRef.current?.appendChild(video), [video]);

  useLayoutEffect(() => {
    if (!video.parentNode) park();
  }, [video, park]);

  useEffect(() => {
    if (!url) return;
    // Read the shared element here rather than closing over the render value: hls.js mutates it.
    const media = getSharedVideo();

    let cancelled = false;
    let hls: Hls | undefined;

    const play = () => {
      // Usually allowed with sound after the click; if the browser refuses, start muted.
      media.play().catch(() => {
        if (cancelled) return;
        media.muted = true;
        media.play().catch(() => !cancelled && setStatus("error"));
      });
    };

    const attach = async () => {
      const { default: HlsLib } = await import("hls.js");
      if (cancelled) return;

      if (HlsLib.isSupported()) {
        let recoveredMedia = false;
        hls = new HlsLib({ liveDurationInfinity: true });
        hls.on(HlsLib.Events.MANIFEST_PARSED, play);
        hls.on(HlsLib.Events.ERROR, (_event, data) => {
          if (!data.fatal || !hls) return;
          if (data.type === HlsLib.ErrorTypes.MEDIA_ERROR && !recoveredMedia) {
            recoveredMedia = true;
            hls.recoverMediaError();
            return;
          }
          setStatus("error");
          hls.destroy();
        });
        hls.loadSource(url);
        hls.attachMedia(media);
      } else if (media.canPlayType("application/vnd.apple.mpegurl")) {
        media.src = url;
        play();
      } else {
        setStatus("error");
      }
    };

    const onPlaying = () => setStatus("playing");
    const onError = () => !hls && setStatus("error");
    media.addEventListener("playing", onPlaying);
    media.addEventListener("error", onError);
    attach().catch(() => !cancelled && setStatus("error"));

    return () => {
      cancelled = true;
      media.removeEventListener("playing", onPlaying);
      media.removeEventListener("error", onError);
      hls?.destroy();
      media.removeAttribute("src");
      media.load();
    };
  }, [url, attempt]);

  useEffect(() => {
    video.setAttribute("aria-label", channel && feed ? `${channel.name}, ${feed.label} feed` : "Live TV");
  }, [video, channel, feed]);

  const stop = useCallback(() => {
    if (document.pictureInPictureElement === video) void document.exitPictureInPicture();
    setSession(null);
    setMode("off");
    setStatus("idle");
  }, [video]);

  // Stable identity: the page player calls it from an unmount cleanup.
  const releasePage = useCallback(() => {
    if (modeRef.current === "page") stop();
  }, [stop]);

  const value = useMemo<LiveTvState>(
    () => ({
      video,
      park,
      channel,
      feed,
      mode,
      status,
      // Each of these (re)connects the stream, so it shows as loading until "playing" fires.
      play: (next, feedId) => {
        setStatus("loading");
        setSession((s) => ({ channel: next, feedId, attempt: (s?.attempt ?? 0) + 1 }));
        setMode((m) => (m === "mini" ? m : "page"));
      },
      setFeed: (feedId) => {
        if (!session || feedId === session.feedId) return;
        setStatus("loading");
        setSession({ ...session, feedId });
      },
      retry: () => {
        if (!session) return;
        setStatus("loading");
        setSession({ ...session, attempt: session.attempt + 1 });
      },
      popOut: () => setMode((m) => (m === "off" ? m : "mini")),
      dock: () => setMode((m) => (m === "off" ? m : "page")),
      stop,
      releasePage,
    }),
    [video, park, session, channel, feed, mode, status, stop, releasePage],
  );

  return (
    <LiveTvContext.Provider value={value}>
      {children}
      {mode === "mini" && <MiniPlayer />}
      <div ref={parkingRef} hidden />
    </LiveTvContext.Provider>
  );
};

/**
 * A place the shared video can be shown. While `active`, the video is moved in here; when the
 * slot deactivates or unmounts, it goes back to the hidden parking node in the same commit,
 * so the next active slot picks it up without interrupting playback.
 */
export const LiveTvSlot = ({ active }: { active: boolean }) => {
  const { video, park } = useLiveTv();
  const slotRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const slot = slotRef.current;
    if (!active || !slot) return;
    slot.appendChild(video);
    return () => {
      if (video.parentNode === slot) park();
    };
  }, [active, video, park]);

  return <div ref={slotRef} className="live-tv-slot" />;
};
