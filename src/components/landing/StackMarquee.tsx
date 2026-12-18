import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SiAngular,
  SiAnthropic,
  SiBun,
  SiDjango,
  SiDocker,
  SiGo,
  SiHuggingface,
  SiMongodb,
  SiNodedotjs,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiRuby,
  SiRust,
  SiSvelte,
  SiVuedotjs,
} from 'react-icons/si';

export function OpenAiGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-label="OpenAI"
      className={className}
    >
      <path d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9 5.98 5.98 0 0 0 4.5 2.01 6.06 6.06 0 0 0 5.77-4.2 5.99 5.99 0 0 0 4-2.9 6.05 6.05 0 0 0-.74-7.08Zm-9.02 12.61a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.79.79 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.53-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.89Zm16.6 3.85L13.1 8.36l2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.67Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.79.79 0 0 0-.4.68Zm1.1-2.36 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5Z" />
    </svg>
  );
}

const ROW_1 = [
  { id: 'anthropic', label: 'Anthropic', Icon: SiAnthropic },
  { id: 'node', label: 'Node.js', Icon: SiNodedotjs },
  { id: 'python', label: 'Python', Icon: SiPython },
  { id: 'go', label: 'Go', Icon: SiGo },
  { id: 'openai', label: 'OpenAI', Icon: OpenAiGlyph },
  { id: 'docker', label: 'Docker', Icon: SiDocker },
  { id: 'huggingface', label: 'Hugging Face', Icon: SiHuggingface },
  { id: 'ruby', label: 'Ruby', Icon: SiRuby },
  { id: 'redis', label: 'Redis', Icon: SiRedis },
  { id: 'postgres', label: 'PostgreSQL', Icon: SiPostgresql },
];

const ROW_2 = [
  { id: 'svelte', label: 'Svelte', Icon: SiSvelte },
  { id: 'php', label: 'PHP', Icon: SiPhp },
  { id: 'bun', label: 'Bun', Icon: SiBun },
  { id: 'rust', label: 'Rust', Icon: SiRust },
  { id: 'django', label: 'Django', Icon: SiDjango },
  { id: 'react', label: 'React', Icon: SiReact },
  { id: 'angular', label: 'Angular', Icon: SiAngular },
  { id: 'mongodb', label: 'MongoDB', Icon: SiMongodb },
  { id: 'vue', label: 'Vue', Icon: SiVuedotjs },
];

function StackTile({
  label,
  Icon,
}: {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div
      title={label}
      className="flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-[4px] border border-white/[0.1] bg-[#141416]/90 text-white transition-colors hover:border-white/[0.22]"
    >
      <Icon className="h-9 w-9" />
    </div>
  );
}

export function StackMarquee() {
  return (
    <section className="relative overflow-hidden border-t border-white/[0.08] py-20 sm:py-24">
      {/* Right-biased Violet Grainy Band Fading to Left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(65% 110% at 88% 55%, rgba(122,92,255,0.42) 0%, rgba(76,47,208,0.34) 40%, rgba(42,20,112,0.22) 68%, transparent 100%)',
        }}
      />
      <div className="landing-grain absolute inset-0" />

      <div className="relative z-10 mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[480px_1fr]">
          {/* Left Copy & CTA */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <h2
              style={{ fontSize: 'clamp(36px, 4.5vw, 68px)' }}
              className="font-sans font-normal leading-[1.03] tracking-[-0.045em] text-white"
            >
              Whatever your stack,
              <br />
              it runs on RecallOps
            </h2>

            <Link
              to="/integrations"
              className="group mt-8 inline-flex h-[48px] items-center gap-2 rounded-[2px] bg-white px-6 text-[15px] font-medium text-[#0b0b0c] transition-colors hover:bg-[#e5e5e7]"
            >
              <span>View templates</span>
              <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
            </Link>
          </motion.div>

          {/* Right Opposing Double Infinite Marquee */}
          <div className="relative -mr-4 overflow-hidden [mask-image:linear-gradient(to_right,transparent_0%,black_16%,black_94%,transparent_100%)] lg:-mr-[90px]">
            <div className="space-y-4">
              {/* Row 1 -> Leftward */}
              <motion.div
                className="flex w-max gap-4"
                animate={{ x: ['0%', '-50%'] }}
                transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
              >
                {[...ROW_1, ...ROW_1].map((item, idx) => (
                  <StackTile
                    key={`r1-${item.id}-${idx}`}
                    label={item.label}
                    Icon={item.Icon}
                  />
                ))}
              </motion.div>

              {/* Row 2 -> Rightward */}
              <motion.div
                className="flex w-max gap-4"
                animate={{ x: ['-50%', '0%'] }}
                transition={{ duration: 40, ease: 'linear', repeat: Infinity }}
              >
                {[...ROW_2, ...ROW_2].map((item, idx) => (
                  <StackTile
                    key={`r2-${item.id}-${idx}`}
                    label={item.label}
                    Icon={item.Icon}
                  />
                ))}
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
