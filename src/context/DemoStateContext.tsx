import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STAGE_CONFIGS } from '../config/navigation';
import type { DemoStage } from '../types/shell';

export type LiveIncidentResolution = 'investigating' | 'mitigated' | 'rejected';

interface SimulatedIncident {
  active: boolean;
  incidentId: string | null;
  triggeredAt: string | null;
  deploySha: string;
  signature: string;
  resolution: LiveIncidentResolution;
}

interface DemoStateContextValue {
  stage: DemoStage;
  setStage: (stage: DemoStage) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  simulatedIncident: SimulatedIncident;
  simulateSev1: () => void;
  mitigateSev1: () => void;
  rejectSev1: () => void;
  clearSev1: () => void;
  extraRetainedCount: number;
  incrementRetainedCount: () => void;
  serviceHealth: 'Healthy' | 'Degraded';
}

const DemoStateContext = createContext<DemoStateContextValue | null>(null);

export function DemoStateProvider({ children }: { children: React.ReactNode }) {
  const [stage, setStageState] = useState<DemoStage>('INC_20');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [extraRetainedCount, setExtraRetainedCount] = useState(0);
  const [simulatedIncident, setSimulatedIncident] = useState<SimulatedIncident>({
    active: false,
    incidentId: null,
    triggeredAt: null,
    deploySha: '',
    signature: '',
    resolution: 'investigating',
  });

  const setStage = useCallback((nextStage: DemoStage) => {
    setStageState(nextStage);
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const simulateSev1 = useCallback(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    setSimulatedIncident({
      active: true,
      incidentId: null,
      triggeredAt: `${hh}:${mm}:${ss}`,
      deploySha: 'live',
      signature: 'HTTP 504 Gateway Timeout · Manual Alert Trigger',
      resolution: 'investigating',
    });
  }, []);

  const mitigateSev1 = useCallback(() => {
    setSimulatedIncident((prev) => ({
      ...prev,
      active: false,
      resolution: 'mitigated',
    }));
  }, []);

  const rejectSev1 = useCallback(() => {
    setSimulatedIncident((prev) => ({
      ...prev,
      resolution: 'rejected',
    }));
  }, []);

  const clearSev1 = useCallback(() => {
    setSimulatedIncident((prev) => ({
      ...prev,
      active: false,
      resolution: 'investigating',
    }));
  }, []);

  const incrementRetainedCount = useCallback(() => {
    setExtraRetainedCount((prev) => prev + 1);
  }, []);

  const serviceHealth: 'Healthy' | 'Degraded' =
    simulatedIncident.active && simulatedIncident.resolution !== 'mitigated'
      ? 'Degraded'
      : 'Healthy';

  const value = useMemo<DemoStateContextValue>(
    () => ({
      stage,
      setStage,
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebar,
      commandPaletteOpen,
      setCommandPaletteOpen,
      searchQuery,
      setSearchQuery,
      simulatedIncident,
      simulateSev1,
      mitigateSev1,
      rejectSev1,
      clearSev1,
      extraRetainedCount,
      incrementRetainedCount,
      serviceHealth,
    }),
    [
      stage,
      setStage,
      sidebarCollapsed,
      toggleSidebar,
      commandPaletteOpen,
      searchQuery,
      simulatedIncident,
      simulateSev1,
      mitigateSev1,
      rejectSev1,
      clearSev1,
      extraRetainedCount,
      incrementRetainedCount,
      serviceHealth,
    ],
  );

  return (
    <DemoStateContext.Provider value={value}>
      {children}
    </DemoStateContext.Provider>
  );
}

export function useDemoState() {
  const ctx = useContext(DemoStateContext);
  if (!ctx) {
    throw new Error('useDemoState must be used within DemoStateProvider');
  }
  return ctx;
}

export function getActiveStageConfig(stage: DemoStage) {
  return STAGE_CONFIGS[stage];
}
