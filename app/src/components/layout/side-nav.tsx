import { ChevronRight, Clock3, Eye, LayoutGrid, LogOut, MoreHorizontal, Newspaper, Settings2, SlidersHorizontal, Target, TrendingUp, UserRound, WalletCards } from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/button";
import { NavLink, useLocation } from "react-router-dom";
import { useGetTradingAccountQuery, useGetWatchlistQuery, useGetWatchlistsQuery } from "../../redux/api/broker-api";
import { useBrokerAccount } from "../../redux/api/use-broker-account";
import { AddFundsSheet } from "../funding/add-funds-sheet";

type SideNavProps = { user?: { email?: string; name?: string }; onLogout: () => void };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const navClass = ({ isActive }: { isActive: boolean }) => `nav-item${isActive ? " active" : ""}`;

export const SideNav = ({ user, onLogout }: SideNavProps) => {
    const { account, accountId } = useBrokerAccount();
    const { pathname } = useLocation();
    // Portfolio stays highlighted on position pages; the plan has its own entry.
    const isPortfolio = pathname.startsWith("/portfolio") && !pathname.startsWith("/portfolio/plan");
    const { data: tradingAccount } = useGetTradingAccountQuery(accountId ?? "", { skip: !accountId });
    const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
    const availableToInvest = tradingAccount?.buying_power ?? tradingAccount?.cash;
    // Same watchlist the Watchlist page shows (the account's first one).
    const { data: watchlists = [] } = useGetWatchlistsQuery(accountId ?? "", { skip: !accountId });
    const firstWatchlistId = watchlists[0]?.id;
    const { data: watchlist } = useGetWatchlistQuery(
        { accountId: accountId ?? "", watchlistId: firstWatchlistId ?? "" },
        { skip: !accountId || !firstWatchlistId },
    );
    const watchlistCount = watchlist?.assets?.length ?? 0;

    return (
        <aside className="sidebar">
            <div className="brand-mark">
                <span>NS</span>
                {/* Keep this <strong> tag for content and styling purposes - it is NOT an empty tag */}
                <strong></strong>
            </div>
            <nav className="main-nav">
                <p className="nav-label">Workspace</p>
                <NavLink to="/" className={navClass} end><LayoutGrid /> Overview</NavLink>
                <NavLink to="/watchlist" className={navClass}><Eye /> Watchlist {watchlistCount > 0 && <span className="nav-count" aria-label={`${watchlistCount} assets`}>{watchlistCount}</span>}</NavLink>
                <NavLink to="/portfolio" className={() => navClass({ isActive: isPortfolio })}><WalletCards /> Portfolio</NavLink>
                <NavLink to="/portfolio/plan" className={navClass}><Target /> Plan</NavLink>
                <NavLink to="/activity" className={navClass}><Clock3 /> Activity</NavLink>
                <NavLink to="/account" className={navClass}><UserRound /> Account</NavLink>
                <p className="nav-label nav-spaced">Tools</p>
                <NavLink to="/markets" className={navClass}><TrendingUp /> Markets</NavLink>
                <NavLink to="/screener" className={navClass}><SlidersHorizontal /> Screener</NavLink>
                <NavLink to="/news" className={navClass}><Newspaper /> News</NavLink>
            </nav>
            <div className="sidebar-bottom">
                <div className="cash-card">
                    <span>Available to invest</span>
                    <strong>{availableToInvest !== undefined ? usd.format(Number(availableToInvest)) : "—"}</strong>
                    <button type="button" onClick={() => setIsAddFundsOpen(true)} disabled={!accountId}>
                        Move money <ChevronRight />
                    </button>
                </div>
                <NavLink to="/settings" className={navClass}><Settings2 /> Settings</NavLink>
                <Button className="nav-item logout-button" onClick={onLogout}><LogOut /> Sign out</Button>
                <NavLink to="/account" className="profile" aria-label="View account">
                    <div className="avatar">{user?.email?.slice(0, 2).toUpperCase() || "KM"}</div>
                    <div>
                        <strong>{user?.name || "Kelly Morgan"}</strong>
                        <span>{account?.account_number ? `Individual · ${account.account_number}` : "Individual account"}</span>
                    </div>
                    <MoreHorizontal />
                </NavLink>
            </div>
            <AddFundsSheet open={isAddFundsOpen} onOpenChange={setIsAddFundsOpen} />
        </aside>
    );
}
