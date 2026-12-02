import { ArrowUpRight, Maximize2, Minimize2, PictureInPicture2, Play, RotateCcw, Tv, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Segmented } from "../account/account-ui";
import { useLiveTv } from "../../context/live-tv-context";
import type { LiveChannel } from "../../lib/live-tv";
import { LiveTvSlot } from "./live-tv-provider";

/**
 * Page player for a live HLS channel. The stream itself lives in <LiveTvProvider>, so it can be
 * popped out into the floating mini player and keep playing while the viewer moves around the
 * app. Nothing is fetched until the viewer presses play.
 *
 * Theater mode is owned by the parent, which lays the page out around a wider player. Pass
 * `onTheaterChange` to show the toggle; Escape also leaves theater mode.
 */
export const LiveTv = ({
  channel,
  theater = false,
  onTheaterChange,
}: {
  channel: LiveChannel;
  theater?: boolean;
  onTheaterChange?: (theater: boolean) => void;
}) => {
  const tv = useLiveTv();
  const { releasePage } = tv;
  const isThisChannel = tv.channel?.id === channel.id;
  const onPage = isThisChannel && tv.mode === "page";
  const inMini = isThisChannel && tv.mode === "mini";
  const status = onPage ? tv.status : "idle";

  // Before playback starts, the feed choice is local; after that it follows the shared stream.
  const [pendingFeedId, setPendingFeedId] = useState(channel.feeds[0].id);
  const feedId = isThisChannel && tv.feed ? tv.feed.id : pendingFeedId;
  const feed = channel.feeds.find((f) => f.id === feedId) ?? channel.feeds[0];

  // Leaving the page stops the stream, unless it was popped out into the mini player.
  useEffect(() => releasePage, [releasePage]);

  useEffect(() => {
    if (!theater || !onTheaterChange) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) onTheaterChange(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theater, onTheaterChange]);

  const selectFeed = (id: string) => {
    setPendingFeedId(id);
    if (isThisChannel) tv.setFeed(id);
  };

  const popOut = () => {
    onTheaterChange?.(false);
    tv.popOut();
  };

  return (
    <section className="panel live-tv" aria-label={`${channel.name} live stream`}>
      <div className="live-tv-heading">
        <div>
          <p className="eyebrow">Watch live</p>
          <h2>
            {channel.name}
            {status === "playing" && <span className="live-tv-badge">Live</span>}
          </h2>
        </div>
        <div className="live-tv-actions">
          {onPage && (
            <button
              type="button"
              className="live-tv-action"
              title="Keep watching while you use the rest of the platform"
              onClick={popOut}
            >
              <PictureInPicture2 aria-hidden="true" />
              <span>Pop out</span>
            </button>
          )}
          {onTheaterChange && !inMini && (
            <button
              type="button"
              className="live-tv-action live-tv-theater"
              aria-pressed={theater}
              title={theater ? "Exit theater mode (Esc)" : "Theater mode"}
              onClick={() => onTheaterChange(!theater)}
            >
              {theater ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
              <span>{theater ? "Exit theater" : "Theater"}</span>
            </button>
          )}
          <a href={channel.website} target="_blank" rel="noopener noreferrer" aria-label={`Open ${channel.name} website`}>
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="live-tv-screen">
        <LiveTvSlot active={onPage} />
        {!onPage && !inMini && (
          <button type="button" className="live-tv-overlay" onClick={() => tv.play(channel, feed.id)}>
            <span className="live-tv-play">
              <Play aria-hidden="true" />
            </span>
            Play {feed.label} feed
          </button>
        )}
        {inMini && (
          <div className="live-tv-overlay passive">
            <p>Playing in the mini player.</p>
            <button type="button" className="live-tv-retry" onClick={tv.dock}>
              <Undo2 aria-hidden="true" /> Bring it back
            </button>
          </div>
        )}
        {status === "loading" && (
          <div className="live-tv-overlay passive" role="status">
            <Tv aria-hidden="true" /> Connecting...
          </div>
        )}
        {status === "error" && (
          <div className="live-tv-overlay passive" role="alert">
            <p>The {feed.label} feed isn't available right now.</p>
            <button type="button" className="live-tv-retry" onClick={tv.retry}>
              <RotateCcw aria-hidden="true" /> Try again
            </button>
          </div>
        )}
      </div>

      {channel.feeds.length > 1 && (
        <Segmented
          label="Regional feed"
          options={channel.feeds.map((f) => ({ value: f.id, label: f.label }))}
          value={feed.id}
          onChange={selectFeed}
        />
      )}
    </section>
  );
};
