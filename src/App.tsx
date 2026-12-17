import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/shell/AppShell';
import { DemoStateProvider } from './context/DemoStateContext';
import { Incidents } from './pages/Incidents';
import { Integrations } from './pages/Integrations';
import { ConnectTarget } from './pages/ConnectTarget';
import { LearningCurve } from './pages/LearningCurve';
import { LiveTail } from './pages/LiveTail';
import { MemoryBank } from './pages/MemoryBank';
import { WarRoom } from './pages/WarRoom';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <DemoStateProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<Navigate to="/war-room" replace />} />

              {/* AI SRE War Room */}
              <Route path="/war-room" element={<WarRoom />} />
              <Route path="/war-room/:sub" element={<WarRoom />} />

              {/* Better Stack Incidents */}
              <Route path="/incidents" element={<Incidents />} />
              <Route path="/incidents/:sub" element={<Incidents />} />

              {/* Telemetry / Live Tail */}
              <Route path="/live-tail" element={<LiveTail />} />
              <Route path="/live-tail/:sub" element={<LiveTail />} />

              {/* Hindsight Memory Bank */}
              <Route
                path="/memory-bank"
                element={<MemoryBank defaultTab="observations" />}
              />
              <Route
                path="/memory-bank/incidents"
                element={<MemoryBank defaultTab="facts" />}
              />
              <Route
                path="/memory-bank/anti-patterns"
                element={<MemoryBank defaultTab="directives" />}
              />
              <Route
                path="/memory-bank/:sub"
                element={<MemoryBank defaultTab="observations" />}
              />

              {/* Living Runbooks */}
              <Route
                path="/runbooks"
                element={<MemoryBank defaultTab="authority" />}
              />
              <Route
                path="/runbooks/reflect"
                element={<MemoryBank defaultTab="observations" />}
              />
              <Route
                path="/runbooks/:sub"
                element={<MemoryBank defaultTab="authority" />}
              />

              {/* Learning Curve (Incident 1 -> 5 -> 20) */}
              <Route path="/learning-curve" element={<LearningCurve />} />

              {/* Integrations & MCP */}
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/integrations/:sub" element={<Integrations />} />

              {/* Connect Repo & Live Target Monitor */}
              <Route path="/targets" element={<ConnectTarget />} />

              <Route path="*" element={<Navigate to="/war-room" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </DemoStateProvider>
    </MotionConfig>
  );
}

export default App;
