/**
 * Live TV feeds, curated from the iptv-org playlist (https://iptv-org.github.io/iptv/index.m3u).
 *
 * Only Bloomberg's own HLS manifests are listed here: they are served over HTTPS and send
 * `Access-Control-Allow-Origin: *` on the playlists and segments, so the browser can play them
 * directly. The playlist's other "Bloomberg TV" entries point at third-party relays (plain
 * HTTP or bare IPs) that are blocked as mixed content and come and go without notice.
 *
 * `id` matches the iptv-org channel id (`tvg-id`) and feed suffix, so a feed can be looked up
 * in the iptv-org channels.json if more metadata is needed later.
 */
/** Route whose page hosts the full live TV player; the mini player's "back" button returns here. */
export const LIVE_TV_PAGE = "/news";

export type LiveFeed = {
  id: string;
  label: string;
  url: string;
};

export type LiveChannel = {
  id: string;
  name: string;
  website: string;
  feeds: readonly LiveFeed[];
};

export const BLOOMBERG_TV: LiveChannel = {
  id: "BloombergTV.us",
  name: "Bloomberg TV",
  website: "https://www.bloomberg.com/live/us",
  feeds: [
    { id: "BloombergTV.us@US", label: "US", url: "https://www.bloomberg.com/media-manifest/streams/us.m3u8" },
    { id: "BloombergTV.us@Europe", label: "Europe", url: "https://www.bloomberg.com/media-manifest/streams/eu.m3u8" },
    { id: "BloombergTV.us@Asia", label: "Asia", url: "https://www.bloomberg.com/media-manifest/streams/asia.m3u8" },
  ],
};
