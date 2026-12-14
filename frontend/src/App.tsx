import { Suspense, lazy, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { GuestOnlyRoute } from './components/auth/GuestOnlyRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { IntroSplash } from './components/common/IntroSplash';
import { VeyraLoader } from './components/common/VeyraLoader';
import { MainLayout } from './components/layout/MainLayout';
import { AuthProvider } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';

const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const AssistantPage = lazy(() =>
  import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage }))
);
const AuthCallbackPage = lazy(() =>
  import('./pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage }))
);
const BudgetPage = lazy(() =>
  import('./pages/BudgetPage').then((m) => ({ default: m.BudgetPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ExplorePage = lazy(() =>
  import('./pages/ExplorePage').then((m) => ({ default: m.ExplorePage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ItineraryPreviewPage = lazy(() =>
  import('./pages/ItineraryPreviewPage').then((m) => ({ default: m.ItineraryPreviewPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const MyTripsPage = lazy(() =>
  import('./pages/MyTripsPage').then((m) => ({ default: m.MyTripsPage }))
);
const PlanTripPage = lazy(() =>
  import('./pages/PlanTripPage').then((m) => ({ default: m.PlanTripPage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('./pages/PrivacyPolicyPage').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const SavedPlacesPage = lazy(() =>
  import('./pages/SavedPlacesPage').then((m) => ({ default: m.SavedPlacesPage }))
);
const SavedTripPage = lazy(() =>
  import('./pages/SavedTripPage').then((m) => ({ default: m.SavedTripPage }))
);
const SharedTripPage = lazy(() =>
  import('./pages/SharedTripPage').then((m) => ({ default: m.SharedTripPage }))
);
const SignupPage = lazy(() =>
  import('./pages/SignupPage').then((m) => ({ default: m.SignupPage }))
);
const TermsOfServicePage = lazy(() =>
  import('./pages/TermsOfServicePage').then((m) => ({ default: m.TermsOfServicePage }))
);

function RouteLoadingFallback() {
  return <VeyraLoader fullScreen />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <AuthProvider>
      <IntroSplash />
      <BrowserRouter>
        <ScrollToTop />
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3400,
            style: {
              background: '#20231F',
              color: '#FAF9F6',
              borderRadius: '9999px',
              fontSize: '13px',
              padding: '10px 18px',
            },
          }}
        />
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route element={<MainLayout />}>
              {/* Public routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/plan" element={<PlanTripPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/terms" element={<TermsOfServicePage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/shared/trip/:token" element={<SharedTripPage />} />

              {/* Guest-only auth routes */}
              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <LoginPage />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/signup"
                element={
                  <GuestOnlyRoute>
                    <SignupPage />
                  </GuestOnlyRoute>
                }
              />

              {/* Protected routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-trips"
                element={
                  <ProtectedRoute>
                    <MyTripsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-trips/:tripId"
                element={
                  <ProtectedRoute>
                    <SavedTripPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/saved-places"
                element={
                  <ProtectedRoute>
                    <SavedPlacesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/itinerary/preview"
                element={
                  <ProtectedRoute>
                    <ItineraryPreviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <AssistantPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/budget"
                element={
                  <ProtectedRoute>
                    <BudgetPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
