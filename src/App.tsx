import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute.tsx";

import LandingPage from "./pages/LandingPage.tsx";
import Login from "./pages/Login.tsx";
import NotFound from "./pages/NotFound.tsx";
import FarmerDashboard from "./pages/FarmerDashboard.tsx";
import OfficerDashboard from "./pages/OfficerDashboard.tsx";
import RSKDashboard from "./pages/RSKDashboard.tsx";
import JudgeView from "./pages/JudgeView.tsx";
import Crops from "./pages/Crops.tsx";
import Weather from "./pages/Weather.tsx";
import Alerts from "./pages/Alerts.tsx";
import Advisory from "./pages/Advisory.tsx";
import Contact from "./pages/Contact.tsx";
import Market from "./pages/Market.tsx";
import Settings from "./pages/Settings.tsx";
import SatelliteAnalysis from "./pages/SatelliteAnalysis.tsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner richColors position="top-right" />
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />

            {/* Farmer routes */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['farmer']}><FarmerDashboard /></ProtectedRoute>} />
            <Route path="/crops" element={<ProtectedRoute allowedRoles={['farmer']}><Crops /></ProtectedRoute>} />

            {/* Shared farmer routes */}
            <Route path="/weather" element={<ProtectedRoute><Weather /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
            <Route path="/advisory" element={<ProtectedRoute><Advisory /></ProtectedRoute>} />
            <Route path="/market" element={<ProtectedRoute><Market /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/satellite" element={<ProtectedRoute><SatelliteAnalysis /></ProtectedRoute>} />
            <Route path="/contact" element={<Contact />} />

            {/* Officer */}
            <Route path="/officer" element={<ProtectedRoute allowedRoles={['officer']}><OfficerDashboard /></ProtectedRoute>} />

            {/* RSK */}
            <Route path="/rsk" element={<ProtectedRoute allowedRoles={['rsk']}><RSKDashboard /></ProtectedRoute>} />

            {/* Judge / Validator */}
            <Route path="/judge" element={<JudgeView />} />
            <Route path="/validation" element={<JudgeView />} />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
