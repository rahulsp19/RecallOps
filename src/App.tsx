import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ALWAYS_DASHBOARD_KEY } from './components/landing/Toast';
import { AppShell } from './components/shell/AppShell';
import { AuthProvider } from './context/AuthContext';
import { DemoStateProvider } from './context/DemoStateContext';
import { ConnectTarget } from './pages/ConnectTarget';
import { Incidents } from './pages/Incidents';
import { Integrations } from './pages/Integrations';
import { LandingPage } from './pages/LandingPage';
import { LearningCurve } from './pages/LearningCurve';
import { LiveTail } from './pages/LiveTail';
import { LoginPage } from './pages/LoginPage';
import { MemoryBank } from './pages/MemoryBank';
import { WarRoom } from './pages/WarRoom';

function HomeRoute() {
  try {
    if (window.localStorage.getItem(ALWAYS_DASHBOARD_KEY) === 'true') {
      return <Navigate to="/war-room" replace />;
    }
  } catch {
    // Ignore storage errors
  }
  return <LandingPage />;
}

function DashboardLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <DemoStateProvider>
          <BrowserRouter>
            <Routes>
              {/* Render-style RecallOps Marketing Landing Page & Demo GitHub OAuth */}
              <Route path="/" element={<HomeRoute />} />
              <Route path="/landing" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />

            {/* RecallOps Dashboard Console Routes */}
            <Route
              path="/war-room"
              element={
                <DashboardLayout>
                  <WarRoom />
                </DashboardLayout>
              }
            />
            <Route
              path="/war-room/:sub"
              element={
                <DashboardLayout>
                  <WarRoom />
                </DashboardLayout>
              }
            />

            <Route
              path="/incidents"
              element={
                <DashboardLayout>
                  <Incidents />
                </DashboardLayout>
              }
            />
            <Route
              path="/incidents/:sub"
              element={
                <DashboardLayout>
                  <Incidents />
                </DashboardLayout>
              }
            />

            <Route
              path="/live-tail"
              element={
                <DashboardLayout>
                  <LiveTail />
                </DashboardLayout>
              }
            />
            <Route
              path="/live-tail/:sub"
              element={
                <DashboardLayout>
                  <LiveTail />
                </DashboardLayout>
              }
            />

            <Route
              path="/memory-bank"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="observations" />
                </DashboardLayout>
              }
            />
            <Route
              path="/memory-bank/incidents"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="facts" />
                </DashboardLayout>
              }
            />
            <Route
              path="/memory-bank/anti-patterns"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="directives" />
                </DashboardLayout>
              }
            />
            <Route
              path="/memory-bank/:sub"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="observations" />
                </DashboardLayout>
              }
            />

            <Route
              path="/runbooks"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="authority" />
                </DashboardLayout>
              }
            />
            <Route
              path="/runbooks/reflect"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="observations" />
                </DashboardLayout>
              }
            />
            <Route
              path="/runbooks/:sub"
              element={
                <DashboardLayout>
                  <MemoryBank defaultTab="authority" />
                </DashboardLayout>
              }
            />

            <Route
              path="/learning-curve"
              element={
                <DashboardLayout>
                  <LearningCurve />
                </DashboardLayout>
              }
            />

            <Route
              path="/integrations"
              element={
                <DashboardLayout>
                  <Integrations />
                </DashboardLayout>
              }
            />
            <Route
              path="/integrations/:sub"
              element={
                <DashboardLayout>
                  <Integrations />
                </DashboardLayout>
              }
            />

            <Route
              path="/targets"
              element={
                <DashboardLayout>
                  <ConnectTarget />
                </DashboardLayout>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DemoStateProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
