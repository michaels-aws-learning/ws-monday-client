import { Bell, Menu } from "lucide-react";
import { Button } from "../ui/button";
import { SymbolSearch } from "../markets/symbol-search";
import { GLOBAL_RECENT_SEARCHES } from "../../lib/recent-searches";
import { useMarketStatus } from "../../redux/api/use-market-status";

export const TopNav = () => {
    const { phase, label, detail } = useMarketStatus();

    return (
        <header className="topbar">
            <div className="mobile-brand">
                <div className="brand-mark"><span>WSM</span><strong>Wall Street Monday</strong></div>
            </div>
            <SymbolSearch className="search-bar" enableShortcut showShortcutHint recentKey={GLOBAL_RECENT_SEARCHES} />
            <div className="top-actions">
                <Button className="icon-button" aria-label="Notifications"><Bell /><i /></Button>
                <Button
                    className="market-status"
                    data-phase={phase}
                    title={detail}
                    aria-label={detail ? `${label}. ${detail}` : label}
                >
                    <span /> {label}
                </Button>
                <Button className="mobile-menu" aria-label="Open menu"><Menu /></Button>
            </div>
        </header>
    );
}
