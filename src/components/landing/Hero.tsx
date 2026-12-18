import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight, Copy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { HERO_COPY } from '../../data/landingContent';
import { DashboardMock } from './DashboardMock';

export function Hero() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const handleCopyAgent = async () => {
    try {
      await navigator.clipboard.writeText(HERO_COPY.mcpCommand);
    } catch {
      // Fallback safely if clipboard unavailable
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="relative overflow-hidden pt-14 pb-0 sm:pt-20">
      {/* Faint Coordinate Grid Backing matching Screenshot 1 */}
      <div
        aria-hidden="true"
        className="landing-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[520px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]"
      />

      <div className="relative mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1060px]"
        >
          <h1
            style={{ fontSize: 'clamp(44px, 7vw, 100px)' }}
            className="font-sans font-normal leading-[1.01] tracking-[-0.045em] text-white"
          >
            <span className="block">{HERO_COPY.headlineLine1}</span>
            <span className="block">
              {HERO_COPY.headlinePrefix}
              <span className="bg-gradient-to-r from-white via-[#f7d8f7] to-[#f2b8ea] bg-clip-text text-transparent">
                {HERO_COPY.headlineAccent}
              </span>
            </span>
          </h1>

          <p className="mt-6 max-w-[780px] text-[18px] leading-[1.55] font-normal text-[#b4b4bb] sm:text-[21px]">
            {HERO_COPY.subhead}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              to={user ? '/war-room' : '/login'}
              className="group inline-flex h-[48px] items-center gap-2 rounded-[2px] bg-white px-6 text-[15px] font-medium text-[#0b0b0c] transition-all duration-150 hover:bg-[#e7e7ea]"
            >
              <span>{HERO_COPY.primaryCta}</span>
              <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
            </Link>

            <a
              href="#final-cta"
              className="inline-flex h-[48px] items-center rounded-[2px] border border-white/80 bg-transparent px-6 text-[15px] font-medium text-white transition-colors duration-150 hover:border-white hover:bg-white/[0.06]"
            >
              {HERO_COPY.secondaryCta}
            </a>

            <button
              type="button"
              onClick={handleCopyAgent}
              className="inline-flex h-[48px] cursor-pointer items-center gap-2 px-4 text-[14.5px] font-normal text-[#b4b4bb] transition-colors duration-150 hover:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#2ecc8f]" />
                  <span className="text-white">Copied MCP CLI</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>{HERO_COPY.ghostCta}</span>
                </>
              )}
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <DashboardMock />
        </motion.div>
      </div>
    </section>
  );
}
