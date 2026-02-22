import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CustomCursor } from "@/components/CustomCursor";
import { AnimatedBackground } from "@/components/AnimatedBackground";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { LanguageProvider } from "@/hooks/useLanguage";
import { AppLayout } from "@/components/AppLayout";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import UserDashboard from "./pages/UserDashboard";
import Actions from "./pages/Actions";
import Consumption from "./pages/Consumption";
import Colocation from "./pages/Colocation";
import UserProfile from "./pages/UserProfile";
import Notifications from "./pages/Notifications";
import Predictions from "./pages/Predictions";
import SmartNotifications from "./pages/SmartNotifications";
import HousingComparator from "./pages/HousingComparator";
import AdminDashboard from "./pages/AdminDashboard";
import AdminTips from "./pages/AdminTips";
import AdminUsers from "./pages/AdminUsers";
import AIChat from "./pages/AIChat";
import EcoScore from "./pages/EcoScore";
import Challenges from "./pages/Challenges";
import Settings from "./pages/Settings";
import Etiquettes from "./pages/Etiquettes";
import Leaderboard from "./pages/Leaderboard";
import Goals from "./pages/Goals";
import ExportData from "./pages/ExportData";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <AnimatedBackground />
          <CustomCursor />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/onboarding" element={<Onboarding />} />
              
              {/* User routes */}
              <Route element={<AppLayout requiredRole="user" />}>
                <Route path="/dashboard" element={<UserDashboard />} />
                <Route path="/actions" element={<Actions />} />
                <Route path="/eco-score" element={<EcoScore />} />
                <Route path="/challenges" element={<Challenges />} />
                <Route path="/consumption" element={<Consumption />} />
                <Route path="/ai-chat" element={<AIChat />} />
                <Route path="/colocation" element={<Colocation />} />
                <Route path="/profile/:userId" element={<UserProfile />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/predictions" element={<Predictions />} />
                <Route path="/smart-notifications" element={<SmartNotifications />} />
                <Route path="/housing-comparator" element={<HousingComparator />} />
                <Route path="/etiquettes" element={<Etiquettes />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/export" element={<ExportData />} />
                <Route path="/settings" element={<Settings />} />
              </Route>

              {/* Admin routes */}
              <Route element={<AppLayout requiredRole="admin" />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/tips" element={<AdminTips />} />
                <Route path="/admin/users" element={<AdminUsers />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
