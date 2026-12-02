import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { LiveTvProvider } from "../markets/live-tv-provider";
import { SideNav } from "./side-nav";
import { TopNav } from "./top-nav";

type LayoutProps = { children: ReactNode; user?: { email?: string; name?: string }; onLogout: () => void };

export const Layout = ({ children, user, onLogout }: LayoutProps) => {
  const contentRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // The main column is the scroll container, so start each new page at the top.
  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    // Live TV sits above the routes so a popped-out stream keeps playing across pages.
    <LiveTvProvider>
      <div className="app-shell">
        <SideNav user={user} onLogout={onLogout} />
        <main className="main-content" ref={contentRef}>
          <TopNav />
          {children}
        </main>
      </div>
    </LiveTvProvider>
  );
};
