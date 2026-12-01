import { useEffect } from 'react'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppShell from '@/components/app/AppShell';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Onboarding from '@/pages/Onboarding';
import OnboardingDetails from '@/pages/onboarding/Details';
import OnboardingSocials from '@/pages/onboarding/Socials';
import OnboardingVideo from '@/pages/onboarding/Video';
import Landing from '@/pages/Landing';
import EmployerLogin from '@/pages/EmployerLogin';
import EmployerOnboarding from '@/pages/EmployerOnboarding';
import EmployerDashboard from '@/pages/EmployerDashboard';
import RecruiterWebDashboard from '@/pages/RecruiterWebDashboard';
import EmployerWebDashboard from '@/pages/EmployerWebDashboard';
import { getCandidateBasePath } from '@/lib/candidateSlug';

const CandidateLegacyRedirect = ({ subPath = "" }) => {
  const { user } = useAuth();
  return <Navigate to={`${getCandidateBasePath(user)}${subPath}`} replace />;
};

const AuthenticatedApp = () => {
  const { user, isAuthenticated, isLoadingAuth, isLoadingPublicSettings, authError } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Render the main app
  return (
    <Routes>
      {/* Public Landing Pages (Both / and /landing in Mobile App Frame) */}
      <Route path="/" element={<Landing />} />
      <Route path="/landing" element={<Landing />} />
      <Route path="/employer/login" element={<EmployerLogin />} />
      <Route path="/hr/login" element={<EmployerLogin />} />
      <Route path="/employer/onboarding" element={<EmployerOnboarding />} />
      {/* Mobile App View (App Demo Mode - Centered Phone Frame with Swipe Video Decisions) */}
      <Route path="/employer/dashboard" element={<EmployerDashboard />} />
      <Route path="/recruiter/dashboard" element={<EmployerDashboard />} />
      <Route path="/employer" element={<Navigate to="/employer/dashboard" replace />} />
      <Route path="/hr" element={<Navigate to="/employer/dashboard" replace />} />
      <Route path="/hr/dashboard" element={<Navigate to="/employer/dashboard" replace />} />
      <Route path="/recruiter" element={<Navigate to="/recruiter/dashboard" replace />} />

      {/* Enterprise Web ATS & HR Portal (Desktop Full-Width Web Experience) */}
      <Route path="/employer-web/dashboard" element={<EmployerWebDashboard />} />
      <Route path="/employer-web/dashborad" element={<Navigate to="/employer-web/dashboard" replace />} />
      <Route path="/employer-web/workspace" element={<RecruiterWebDashboard />} />
      <Route path="/employer-web" element={<Navigate to="/employer-web/dashboard" replace />} />
      <Route path="/employer/web-dashboard" element={<Navigate to="/employer-web/workspace" replace />} />
      <Route path="/employer/web" element={<Navigate to="/employer-web/workspace" replace />} />

      {/* Candidate Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Protected Candidate Onboarding & Specific /profile-username-id Workspace */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/onboarding" element={<Onboarding />}>
          <Route index element={<Navigate to="details" replace />} />
          <Route path="details" element={<OnboardingDetails />} />
          <Route path="socials" element={<OnboardingSocials />} />
          <Route path="video" element={<OnboardingVideo />} />
        </Route>
        <Route path="/process" element={<CandidateLegacyRedirect subPath="/process" />} />
        <Route path="/profile" element={<CandidateLegacyRedirect subPath="/profile" />} />
        <Route element={<AppShell />}>
          <Route path="/:candidateSlug" element={<></>} />
          <Route path="/:candidateSlug/process" element={<></>} />
          <Route path="/:candidateSlug/profile" element={<></>} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


const AppFrame = () => {
  const location = useLocation();
  const isWebDashboard = location.pathname.startsWith('/employer-web');

  if (isWebDashboard) {
    return (
      <div className="min-h-screen w-full bg-background text-foreground">
        <ScrollToTop />
        <AuthenticatedApp />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#0d0c14] flex justify-center selection:bg-primary/20">
      <div className="w-full max-w-md min-h-screen bg-background relative flex flex-col shadow-[0_0_80px_rgba(0,0,0,0.7)] border-x border-white/[0.06] overflow-x-hidden">
        <ScrollToTop />
        <AuthenticatedApp />
      </div>
    </div>
  );
};

function App() {
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => document.documentElement.classList.toggle('dark', mql.matches);
    applyTheme();
    mql.addEventListener?.('change', applyTheme);
    return () => mql.removeEventListener?.('change', applyTheme);
  }, []);

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AppFrame />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App
