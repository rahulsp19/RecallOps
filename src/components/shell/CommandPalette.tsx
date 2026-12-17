import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Command,
  Compass,
  Layers,
  Search,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  NAV_SECTIONS,
  STAGE_CONFIGS,
  STAGE_ORDER,
} from '../../config/navigation';
import { useDemoState } from '../../context/DemoStateContext';

interface PaletteAction {
  id: string;
  group: 'Actions' | 'Navigation' | 'Demo Stage';
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setStage,
    simulateSev1,
  } = useDemoState();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const actions = useMemo<PaletteAction[]>(() => {
    const routes: PaletteAction[] = NAV_SECTIONS.map((s) => ({
      id: `nav-${s.id}`,
      group: 'Navigation',
      label: `Go to ${s.label}`,
      hint: s.path,
      run: () => navigate(s.path),
    }));

    const stages: PaletteAction[] = STAGE_ORDER.map((id) => ({
      id: `stage-${id}`,
      group: 'Demo Stage',
      label: `Switch to ${STAGE_CONFIGS[id].label}`,
      hint: STAGE_CONFIGS[id].shortTag,
      run: () => setStage(id),
    }));

    return [
      {
        id: 'simulate-sev1',
        group: 'Actions',
        label: 'Simulate SEV-1 Incident (INC-016 · checkout-api)',
        hint: 'SEV-1',
        run: () => {
          simulateSev1();
          navigate('/war-room');
        },
      },
      ...routes,
      ...stages,
    ];
  }, [navigate, setStage, simulateSev1]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q),
    );
  }, [actions, query]);

  const activeIndex =
    filtered.length === 0 ? 0 : Math.min(selectedIndex, filtered.length - 1);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        setSelectedIndex(0);
        return;
      }

      if (!commandPaletteOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        setCommandPaletteOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length,
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        setCommandPaletteOpen(false);
        setQuery('');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commandPaletteOpen,
    setCommandPaletteOpen,
    filtered,
    activeIndex,
  ]);

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-24 backdrop-blur-[2px]"
          onClick={() => setCommandPaletteOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[rgba(255,255,255,0.12)] bg-[#202230] shadow-2xl"
          >
            <div className="flex items-center gap-2.5 border-b border-[rgba(255,255,255,0.065)] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-[#9CA3B8]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Jump to War Room, Live Tail, Memory Bank, or Simulate SEV-1..."
                className="flex-1 bg-transparent text-[13px] text-[#F3F5F8] placeholder-[#9CA3B8] focus:outline-none"
              />
              <kbd className="rounded border border-[rgba(255,255,255,0.08)] bg-[#181A24] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3B8]">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-1.5">
              {filtered.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12.5px] text-[#9CA3B8]">
                  No matching commands for &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const selected = idx === activeIndex;
                  const GroupIcon =
                    item.group === 'Actions'
                      ? AlertTriangle
                      : item.group === 'Navigation'
                        ? Compass
                        : Layers;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.run();
                        setCommandPaletteOpen(false);
                        setQuery('');
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-left text-[12.5px] transition-colors duration-100 ${
                        selected
                          ? 'bg-[#282B3B] text-[#F3F5F8]'
                          : 'text-[#E2E6EE] hover:bg-[#282B3B]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <GroupIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            item.group === 'Actions'
                              ? 'text-[#EF4444]'
                              : item.group === 'Navigation'
                                ? 'text-[#818CF8]'
                                : 'text-[#10B981]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="ml-3 flex shrink-0 items-center gap-2">
                        <span className="rounded border border-[rgba(255,255,255,0.065)] bg-[#181A24] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3B8]">
                          {item.hint}
                        </span>
                        <ArrowRight className="h-3 w-3 text-[#9CA3B8]" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[rgba(255,255,255,0.065)] bg-[#181A24] px-3.5 py-2 text-[11px] text-[#9CA3B8]">
              <span className="flex items-center gap-1.5">
                <Command className="h-3 w-3" />
                <span>↑↓ Navigate · ↵ Run · Esc Close</span>
              </span>
              <span className="font-mono text-[#9CA3B8]">sre_checkout_api</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
