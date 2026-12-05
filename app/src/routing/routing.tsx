import UserProtectedRoute from "../context/use-route-context";
import Dashboard from "../pages/dashboard/dashboard";
import Markets from "../pages/markets/markets";
import AssetDetail from "../pages/markets/asset-detail";
import ChartPopup from "../pages/markets/chart-popup";
import { Navigate, Route, Routes } from "react-router-dom";
import Portfolio from "../pages/portfolio/portfolio";
import PositionDetail from "../pages/portfolio/position-detail";
import InvestmentPlan from "../pages/plan/plan";
import Watchlist from "../pages/watchlist/watchlist";
import Activity from "../pages/activity/activity";
import Account from "../pages/account/account";
import Settings from "../pages/settings/settings";
import Screener from "../pages/screener/screener";
import SearchResults from "../pages/search/search-results";
import News from "../pages/news/news";

export const Routing = () => {
  return (
    <>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        {/* Onboarded users who land on /onboarding go to the dashboard. */}
        <Route path="/onboarding" element={<Navigate to="/" replace />} />
        <Route path="/markets" element={<Markets />} />
        <Route path="/markets/:symbol/chart" element={<ChartPopup />} />
        <Route path="/markets/:symbol" element={<AssetDetail />} />
        <Route path="/screener" element={<UserProtectedRoute><Screener /></UserProtectedRoute>} />
        <Route path="/search" element={<UserProtectedRoute><SearchResults /></UserProtectedRoute>} />
        <Route path="/news" element={<UserProtectedRoute><News /></UserProtectedRoute>} />
        <Route path="/watchlist" element={<UserProtectedRoute><Watchlist /></UserProtectedRoute>} />
        <Route path="/activity" element={<UserProtectedRoute><Activity /></UserProtectedRoute>} />
        <Route path="/account" element={<UserProtectedRoute><Account /></UserProtectedRoute>} />
        <Route path="/profile" element={<Navigate to="/account" replace />} />
        <Route path="/settings" element={<UserProtectedRoute><Settings /></UserProtectedRoute>} />
        <Route
          path="/portfolio"
          element={
            <UserProtectedRoute>
                <Portfolio />
            </UserProtectedRoute>
          }
        />
        <Route path="/portfolio/plan" element={<UserProtectedRoute><InvestmentPlan /></UserProtectedRoute>} />
        <Route path="/portfolio/:symbol" element={<UserProtectedRoute><PositionDetail /></UserProtectedRoute>} />
      </Routes>
    </>
  );
};
