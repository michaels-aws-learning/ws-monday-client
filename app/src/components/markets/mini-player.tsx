import { GripHorizontal, RotateCcw, Tv, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLiveTv } from "../../context/live-tv-context";
import { LIVE_TV_PAGE } from "../../lib/live-tv";
import { LiveTvSlot } from "./live-tv-provider";

/** Gap kept between the mini player and the window edges while dragging. */
const EDGE = 12;
const MIN_WIDTH = 260;
const DEFAULT_WIDTH = 360;
const KEY_STEP = 40;
/** Remembers the width the viewer last resized the mini player to. */
const WIDTH_KEY = "liveTv.miniWidth";

type Drag = { pointerX: number; pointerY: number; startX: number; startY: number; minX: number; minY: number };
type Resize = { pointerX: number; pointerY: number; startWidth: number; maxWidth: number };

const storedWidth = () => {
  const value = Number(localStorage.getItem(WIDTH_KEY));
  return Number.isFinite(value) && value >= MIN_WIDTH ? value : DEFAULT_WIDTH;
};

/**
 * Floating player that keeps the stream on screen while the viewer moves around the app.
 * It sits in the bottom-right corner and can be dragged by its header. Its offset from that
 * corner is kept between 0 and the window's top/left edge. The top-left handle resizes it
 * (also with the arrow keys), and the chosen width is remembered.
 */
export const MiniPlayer = () => {
  const { channel, feed, status, dock, stop, retry } = useLiveTv();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const boxRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const resizeRef = useRef<Resize | null>(null);
  const [width, setWidth] = useState(storedWidth);

  const saveWidth = (value: number) => {
    setWidth(value);
    localStorage.setItem(WIDTH_KEY, String(Math.round(value)));
  };

  /**
   * Widest the player can get without its top or left edge leaving the window. It's anchored
   * at the bottom-right, so it grows up and to the left; height follows the 16:9 video.
   */
  const maxWidthFor = (rect: DOMRect) => {
    const barHeight = rect.height - (rect.width * 9) / 16;
    const byWidth = rect.right - EDGE;
    const byHeight = ((rect.bottom - EDGE - barHeight) * 16) / 9;
    return Math.max(MIN_WIDTH, Math.min(byWidth, byHeight));
  };
  const clampWidth = (value: number, max: number) => Math.min(max, Math.max(MIN_WIDTH, value));

  const onResizeDown = (event: PointerEvent<HTMLDivElement>) => {
    const box = boxRef.current;
    if (!box || event.button !== 0) return;
    const rect = box.getBoundingClientRect();
    resizeRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startWidth: rect.width,
      maxWidth: maxWidthFor(rect),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    const resize = resizeRef.current;
    if (!resize) return;
    // Dragging the top-left corner up or left grows the player; follow whichever axis moved more.
    const dx = resize.pointerX - event.clientX;
    const dy = ((resize.pointerY - event.clientY) * 16) / 9;
    setWidth(clampWidth(resize.startWidth + (Math.abs(dx) > Math.abs(dy) ? dx : dy), resize.maxWidth));
  };

  const onResizeUp = () => {
    if (!resizeRef.current) return;
    resizeRef.current = null;
    saveWidth(width);
  };

  const onResizeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const box = boxRef.current;
    const grow = event.key === "ArrowUp" || event.key === "ArrowLeft";
    const shrink = event.key === "ArrowDown" || event.key === "ArrowRight";
    if (!box || (!grow && !shrink)) return;
    event.preventDefault();
    const rect = box.getBoundingClientRect();
    saveWidth(clampWidth(rect.width + (grow ? KEY_STEP : -KEY_STEP), maxWidthFor(rect)));
  };

  // A smaller window could leave the player off-screen; put it back in its corner.
  useEffect(() => {
    const onResize = () => setOffset({ x: 0, y: 0 });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const box = boxRef.current;
    if (!box || event.button !== 0 || (event.target as Element).closest("button")) return;
    const rect = box.getBoundingClientRect();
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      startX: offset.x,
      startY: offset.y,
      // How far the box can travel left/up from its corner before hitting the edge.
      minX: -(rect.left - offset.x - EDGE),
      minY: -(rect.top - offset.y - EDGE),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const clamp = (value: number, min: number) => Math.min(0, Math.max(min, value));
    setOffset({
      x: clamp(drag.startX + event.clientX - drag.pointerX, drag.minX),
      y: clamp(drag.startY + event.clientY - drag.pointerY, drag.minY),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const backToPage = () => {
    if (pathname !== LIVE_TV_PAGE) navigate(LIVE_TV_PAGE);
    dock();
  };

  if (!channel || !feed) return null;

  return (
    <div
      ref={boxRef}
      className="mini-player"
      role="region"
      aria-label={`${channel.name} mini player`}
      style={{
        width: `min(${width}px, calc(100vw - 40px))`,
        transform: `translate(${offset.x}px, ${offset.y}px)`,
      }}
    >
      <div
        className="mini-player-resize"
        role="slider"
        tabIndex={0}
        aria-label="Mini player size"
        aria-orientation="horizontal"
        aria-valuemin={MIN_WIDTH}
        aria-valuenow={Math.round(width)}
        aria-valuetext={`${Math.round(width)} pixels wide`}
        title="Drag to resize"
        onPointerDown={onResizeDown}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeUp}
        onPointerCancel={onResizeUp}
        onKeyDown={onResizeKey}
      />
      <div
        className="mini-player-bar"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <GripHorizontal className="mini-player-grip" aria-hidden="true" />
        <strong>{channel.name}</strong>
        <span className="mini-player-feed">{feed.label}</span>
        {status === "playing" && <span className="live-tv-badge">Live</span>}
        <div className="mini-player-actions">
          <button type="button" onClick={backToPage} title="Back to the News page" aria-label="Back to the News page">
            <Undo2 aria-hidden="true" />
          </button>
          <button type="button" onClick={stop} title="Close" aria-label="Close live TV">
            <X aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="live-tv-screen">
        <LiveTvSlot active />
        {status === "loading" && (
          <div className="live-tv-overlay passive" role="status">
            <Tv aria-hidden="true" /> Connecting...
          </div>
        )}
        {status === "error" && (
          <div className="live-tv-overlay passive" role="alert">
            <p>The {feed.label} feed isn't available right now.</p>
            <button type="button" className="live-tv-retry" onClick={retry}>
              <RotateCcw aria-hidden="true" /> Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
