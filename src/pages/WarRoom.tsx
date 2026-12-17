import { useCallback, useEffect, useState } from 'react';
import { CenterTriageColumn } from '../components/war-room/CenterTriageColumn';
import { HindsightInspectorColumn } from '../components/war-room/HindsightInspectorColumn';
import { IncidentQueueColumn } from '../components/war-room/IncidentQueueColumn';
import { useDemoState } from '../context/DemoStateContext';
import {
  approvePatch,
  fetchIncidentTriage,
  fetchIncidents,
  reflectMemory,
  triggerIncident,
} from '../services/api';
import type { Incident, StageTriageBundle } from '../types/recallops';

export function WarRoom() {
  const {
    stage,
    simulatedIncident,
    mitigateSev1,
    incrementRetainedCount,
  } = useDemoState();

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bundle, setBundle] = useState<StageTriageBundle | null>(null);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [loadingTriage, setLoadingTriage] = useState(false);
  const [approving, setApproving] = useState(false);

  const loadIncidents = useCallback(async () => {
    try {
      const list = await fetchIncidents();
      setIncidents(list);
      setSelectedId((prev) => {
        if (prev && list.some((i) => i.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } catch {
      // Handled by API offline indicator
    } finally {
      setLoadingQueue(false);
    }
  }, []);

  useEffect(() => {
    void loadIncidents();
    const timer = window.setInterval(() => {
      void loadIncidents();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loadIncidents]);

  const handleTriggerAlert = useCallback(async () => {
    setLoadingTriage(true);
    try {
      const res = await triggerIncident(stage);
      setBundle(res.triage);
      setSelectedId(res.incident.id);
      await loadIncidents();
    } finally {
      setLoadingTriage(false);
    }
  }, [loadIncidents, stage]);

  // Trigger real incident when Simulate SEV-1 CTA is clicked from TopControlBar/Sidebar
  useEffect(() => {
    if (!simulatedIncident.triggeredAt) return;
    void handleTriggerAlert();
  }, [simulatedIncident.triggeredAt, handleTriggerAlert]);

  // Load real triage bundle whenever selected incident or demo stage changes
  useEffect(() => {
    if (!selectedId) {
      setBundle(null);
      return;
    }
    let active = true;
    setLoadingTriage(true);
    fetchIncidentTriage(selectedId, stage)
      .then((res) => {
        if (active) setBundle(res);
      })
      .catch(() => {
        if (active) setBundle(null);
      })
      .finally(() => {
        if (active) setLoadingTriage(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, stage]);

  const handleApprovePatch = async () => {
    const activePatch = bundle?.patch;
    if (!activePatch || approving) return;
    setApproving(true);
    try {
      const [patchRes] = await Promise.all([
        approvePatch(activePatch.id, '@sre/oncall-lead', activePatch.incidentId),
        reflectMemory(activePatch.incidentId, stage),
      ]);
      mitigateSev1();
      incrementRetainedCount();
      await loadIncidents();
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              incident: { ...prev.incident, status: 'mitigated' },
              patch: patchRes.patch,
            }
          : prev,
      );
    } finally {
      setApproving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 min-[1180px]:grid-cols-[215px_1fr_290px] min-[1380px]:grid-cols-[245px_1fr_325px] min-[1180px]:items-start">
      <IncidentQueueColumn
        incidents={incidents}
        selectedId={selectedId}
        onSelect={setSelectedId}
        loading={loadingQueue}
        onTriggerAlert={handleTriggerAlert}
      />

      <CenterTriageColumn
        stage={stage}
        bundle={bundle}
        loading={loadingTriage}
        patch={bundle?.patch ?? null}
        approving={approving}
        onApprovePatch={handleApprovePatch}
        onTriggerAlert={handleTriggerAlert}
      />

      <HindsightInspectorColumn
        stage={stage}
        bundle={bundle}
      />
    </div>
  );
}
