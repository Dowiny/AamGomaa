import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Landing from "./pages/public/Landing";
import Marketplace from "./pages/public/Marketplace";
import ListingDetail from "./pages/public/ListingDetail";
import InvestorPortfolio from "./pages/investor/Portfolio";
import InvestorOnboarding from "./pages/investor/Onboarding";
import LandownerDashboard from "./pages/landowner/Dashboard";
import LandownerOnboarding from "./pages/landowner/Onboarding";
import ListingWizard from "./pages/landowner/ListingWizard";
import DocumentCenter from "./pages/landowner/DocumentCenter";
import AdminReviewQueue from "./pages/admin/ReviewQueue";
export default function App() {
    return (_jsx(Layout, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/", element: _jsx(Landing, {}) }), _jsx(Route, { path: "/marketplace", element: _jsx(Marketplace, {}) }), _jsx(Route, { path: "/listings/:listingId", element: _jsx(ListingDetail, {}) }), _jsx(Route, { path: "/investor/onboarding", element: _jsx(InvestorOnboarding, {}) }), _jsx(Route, { path: "/investor/portfolio", element: _jsx(InvestorPortfolio, {}) }), _jsx(Route, { path: "/landowner/onboarding", element: _jsx(LandownerOnboarding, {}) }), _jsx(Route, { path: "/landowner/dashboard", element: _jsx(LandownerDashboard, {}) }), _jsx(Route, { path: "/landowner/listings/new", element: _jsx(ListingWizard, {}) }), _jsx(Route, { path: "/landowner/listings/:listingId/documents", element: _jsx(DocumentCenter, {}) }), _jsx(Route, { path: "/admin", element: _jsx(AdminReviewQueue, {}) }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }));
}
