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
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Landing />} />

        {/* Marketplace + listings */}
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/listings/:listingId" element={<ListingDetail />} />

        {/* Investor */}
        <Route path="/investor/onboarding" element={<InvestorOnboarding />} />
        <Route path="/investor/portfolio" element={<InvestorPortfolio />} />

        {/* Landowner */}
        <Route path="/landowner/onboarding" element={<LandownerOnboarding />} />
        <Route path="/landowner/dashboard" element={<LandownerDashboard />} />
        <Route path="/landowner/listings/new" element={<ListingWizard />} />
        <Route path="/landowner/listings/:listingId/documents" element={<DocumentCenter />} />

        {/* Admin */}
        <Route path="/admin" element={<AdminReviewQueue />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
