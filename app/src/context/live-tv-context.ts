import { createContext, useContext } from "react";
import type { LiveChannel, LiveFeed } from "../lib/live-tv";

export type LiveTvStatus = "idle" | "loading" | "playing" | "error";

/** Where the shared video is shown: nowhere, in the page's player, or in the floating mini player. */
export type LiveTvMode = "off" | "page" | "mini";

export type LiveTvState = {
  /** The single video element shared by every player surface; it moves between them while playing. */
  video: HTMLVideoElement;
  /** Return the video to the hidden parking node (it must stay in the document to keep playing). */
  park: () => void;
  channel: LiveChannel | null;
  feed: LiveFeed | null;
  mode: LiveTvMode;
  status: LiveTvStatus;
  /** Start (or switch to) a channel feed in the page player. */
  play: (channel: LiveChannel, feedId: string) => void;
  setFeed: (feedId: string) => void;
  retry: () => void;
  /** Move the playing stream into the floating mini player. */
  popOut: () => void;
  /** Move the stream from the mini player back into the page player. */
  dock: () => void;
  stop: () => void;
  /** The page player unmounted: stop, unless the stream lives in the mini player. */
  releasePage: () => void;
};

export const LiveTvContext = createContext<LiveTvState | null>(null);

export const useLiveTv = () => {
  const context = useContext(LiveTvContext);
  if (!context) throw new Error("useLiveTv must be used inside <LiveTvProvider>");
  return context;
};
