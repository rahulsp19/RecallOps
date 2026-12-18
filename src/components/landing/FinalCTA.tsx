import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  SiAngular,
  SiAnthropic,
  SiBun,
  SiDjango,
  SiDocker,
  SiMongodb,
  SiNodedotjs,
  SiPhp,
  SiPostgresql,
  SiPython,
  SiReact,
  SiRedis,
  SiRuby,
  SiRust,
  SiVuedotjs,
} from 'react-icons/si';
import { OpenAiGlyph } from './StackMarquee';

const FLOATING_TILES = [
  { id: 'node', label: 'Node.js', Icon: SiNodedotjs, pos: 'top-[6%] left-[7%]', dur: 4.4, delay: 0 },
  { id: 'anthropic', label: 'Anthropic', Icon: SiAnthropic, pos: 'top-[8%] left-[47%]', dur: 5.1, delay: 0.4 },
  { id: 'redis', label: 'Redis', Icon: SiRedis, pos: 'top-[12%] right-[14%]', dur: 4.8, delay: 0.2 },
  { id: 'php', label: 'PHP', Icon: SiPhp, pos: 'top-[22%] left-[17%]', dur: 5.4, delay: 0.6 },
  { id: 'python', label: 'Python', Icon: SiPython, pos: 'top-[18%] left-[37%]', dur: 4.2, delay: 0.3 },
  { id: 'ruby', label: 'Ruby', Icon: SiRuby, pos: 'top-[18%] right-[36%]', dur: 5.0, delay: 0.7 },
  { id: 'docker', label: 'Docker', Icon: SiDocker, pos: 'top-[40%] left-[8%]', dur: 4.6, delay: 0.5 },
  { id: 'django', label: 'Django', Icon: SiDjango, pos: 'top-[38%] right-[6%]', dur: 5.3, delay: 0.1 },
  { id: 'rust', label: 'Rust', Icon: SiRust, pos: 'top-[55%] left-[18%]', dur: 4.9, delay: 0.8 },
  { id: 'angular', label: 'Angular', Icon: SiAngular, pos: 'top-[54%] right-[16%]', dur: 4.5, delay: 0.2 },
  { id: 'vue', label: 'Vue', Icon: SiVuedotjs, pos: 'bottom-[18%] left-[8%]', dur: 5.6, delay: 0.4 },
  { id: 'mongo', label: 'MongoDB', Icon: SiMongodb, pos: 'bottom-[18%] right-[6%]', dur: 4.7, delay: 0.6 },
  { id: 'bun', label: 'Bun', Icon: SiBun, pos: 'bottom-[6%] left-[17%]', dur: 5.2, delay: 0.9 },
  { id: 'openai', label: 'OpenAI', Icon: OpenAiGlyph, pos: 'bottom-[8%] left-[37%]', dur: 4.3, delay: 0.1 },
  { id: 'react', label: 'React', Icon: SiReact, pos: 'bottom-[8%] right-[36%]', dur: 5.5, delay: 0.5 },
  { id: 'postgres', label: 'PostgreSQL', Icon: SiPostgresql, pos: 'bottom-[6%] right-[17%]', dur: 4.8, delay: 0.3 },
];

export function FinalCTA() {
  return (
    <section
      id="final-cta"
      className="relative flex min-h-[700px] items-center justify-center overflow-hidden border-t border-white/[0.08] py-32 sm:min-h-[780px]"
    >
      {/* Bottom Half Grainy Violet Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%]"
        style={{
          background:
            'radial-gradient(68% 95% at 50% 105%, rgba(194,123,208,0.42) 0%, rgba(122,92,255,0.48) 32%, rgba(76,47,208,0.34) 60%, rgba(42,20,112,0.18) 80%, transparent 100%)',
        }}
      />
      <div className="landing-grain absolute inset-0" />

      {/* Symmetrical Floating Stack Tiles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
      >
        {FLOATING_TILES.map(({ id, label, Icon, pos, dur, delay }) => (
          <motion.div
            key={id}
            animate={{ y: [-8, 8, -8] }}
            transition={{
              duration: dur,
              delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`absolute ${pos} flex h-[84px] w-[84px] items-center justify-center rounded-[4px] border border-white/[0.1] bg-[#141418]/85 text-white backdrop-blur-sm`}
          >
            <Icon className="h-9 w-9" aria-label={label} />
          </motion.div>
        ))}
      </div>

      {/* Centered Heroic CTA */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative z-10 mx-auto max-w-[780px] px-4 text-center"
      >
        <h2
          style={{ fontSize: 'clamp(42px, 5.5vw, 80px)' }}
          className="font-sans font-normal leading-[1.03] tracking-[-0.045em] text-white"
        >
          Start building with RecallOps
        </h2>
        <p className="mt-5 text-[20px] text-[#e4e4e7] sm:text-[26px]">
          Zero ops, zero surprises.
        </p>
        <Link
          to="/war-room"
          className="group mt-9 inline-flex h-[50px] items-center gap-2 rounded-[2px] bg-white px-7 text-[15px] font-medium text-[#0b0b0c] transition-colors hover:bg-[#e5e5e7]"
        >
          <span>Deploy your app for free</span>
          <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
        </Link>
      </motion.div>
    </section>
  );
}
