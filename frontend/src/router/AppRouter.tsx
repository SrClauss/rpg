import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute, PublicOnlyRoute, ProtectedRoute } from './RouteGuards';
import { LandingPage } from '../pages/LandingPage';

// Lazy-loaded routes keep "/" ultra-lightweight (no Konva or 71 token sheets loaded on Landing)
const AppLayout = lazy(() =>
  import('../layouts/AppLayout').then((m) => ({ default: m.AppLayout }))
);
const DemoPage = lazy(() =>
  import('../pages/DemoPage').then((m) => ({ default: m.DemoPage }))
);
const FieldSandboxPage = lazy(() =>
  import('../pages/FieldSandboxPage').then((m) => ({ default: m.FieldSandboxPage }))
);
const LoginPage = lazy(() =>
  import('../pages/auth/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/auth/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('../pages/auth/AuthPages').then((m) => ({ default: m.VerifyEmailPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/auth/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('../pages/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const HubPage = lazy(() =>
  import('../pages/HubPage').then((m) => ({ default: m.HubPage }))
);
const CharactersPage = lazy(() =>
  import('../pages/CharactersPage').then((m) => ({ default: m.CharactersPage }))
);
const NewCampaignPage = lazy(() =>
  import('../pages/NewCampaignPage').then((m) => ({ default: m.NewCampaignPage }))
);
const JoinRoomPage = lazy(() =>
  import('../pages/JoinRoomPage').then((m) => ({ default: m.JoinRoomPage }))
);
const CampaignLobbyPage = lazy(() =>
  import('../pages/CampaignLobbyPage').then((m) => ({ default: m.CampaignLobbyPage }))
);
const CampaignTablePage = lazy(() =>
  import('../pages/CampaignTablePage').then((m) => ({ default: m.CampaignTablePage }))
);
const BillingPage = lazy(() =>
  import('../pages/BillingPage').then((m) => ({ default: m.BillingPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const HomebrewStudioPage = lazy(() =>
  import('../pages/HomebrewStudioPage').then((m) => ({ default: m.HomebrewStudioPage }))
);
const GlobalLobbyPage = lazy(() =>
  import('../pages/GlobalLobbyPage').then((m) => ({ default: m.GlobalLobbyPage }))
);
const AdminLoginPage = lazy(() =>
  import('../pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const RouteFallback: React.FC = () => (
  <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
    <div className="flex items-center gap-2.5">
      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
      <span>Loading...</span>
    </div>
  </div>
);

export const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* Public Landing & Auth */}
        <Route
          path="/"
          element={
            <PublicOnlyRoute>
              <LandingPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/sandbox" element={<FieldSandboxPage />} />
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Admin Portal */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />

        {/* Invite direct link — preserves ?next=/join/:roomCode through signup/login */}
        <Route
          path="/join/:roomCode"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<JoinRoomPage />} />
        </Route>

        {/* Authenticated App Shell */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<HubPage />} />
          <Route path="global-lobby" element={<GlobalLobbyPage />} />
          <Route path="characters" element={<CharactersPage />} />
          <Route path="campaigns/new" element={<NewCampaignPage />} />
          <Route path="campaign/:id/lobby" element={<CampaignLobbyPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="homebrew" element={<HomebrewStudioPage />} />
        </Route>

        {/* Full-bleed Campaign Tactical / Roleplay Table */}
        <Route
          path="/app/campaign/:id"
          element={
            <ProtectedRoute>
              <CampaignTablePage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};
