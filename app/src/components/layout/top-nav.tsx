import { Bell, Menu } from "lucide-react";
import { Button } from "../ui/button";
import { SymbolSearch } from "../markets/symbol-search";
import { useGetMarketClockQuery } from "../../redux/api/broker-api";

const phaseLabels: Record<string, string> = {
  closed: "Market closed",
  pre: "Pre-market",
  core: "Market open",
  lunch: "Market break",
  post: "After hours",
};

export const TopNav = () => {
    const { data } = useGetMarketClockQuery();
    const phase = data?.clocks[0]?.phase;
    const status = phase ? phaseLabels[phase] ?? "Market status" : "Market status";

    return (
        <header className="topbar">
            <div className="mobile-brand">
                <div className="brand-mark"><span>WSM</span><strong>Wall Street Monday</strong></div>
            </div>
            <SymbolSearch className="search-bar" enableShortcut showShortcutHint />
            <div className="top-actions">
                <Button className="icon-button" aria-label="Notifications"><Bell /><i /></Button>
                <Button className="market-status" data-phase={phase}><span /> {status}</Button>
                <Button className="mobile-menu" aria-label="Open menu"><Menu /></Button>
            </div>
        </header>
    );
}
