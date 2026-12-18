import { motion } from 'framer-motion';
import {
  Code2,
  Database,
  FolderGit2,
  Layers,
  Monitor,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { PRIMITIVES_ITEMS } from '../../data/landingContent';

function PrimitiveIcon({ kind }: { kind: string }) {
  const cls = 'h-7 w-7 text-[#a99bff] stroke-[1.5]';
  switch (kind) {
    case 'monitor':
      return <Monitor className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'folder':
      return <FolderGit2 className={cls} />;
    case 'database':
      return <Database className={cls} />;
    case 'workflow':
      return <Workflow className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

export function PrimitivesGrid() {
  return (
    <section className="py-[100px] sm:py-[130px]">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <h2
            style={{ fontSize: 'clamp(36px, 4.8vw, 72px)' }}
            className="font-sans font-normal leading-[1.03] tracking-[-0.045em] text-white"
          >
            Intuitive infrastructure
            <br />
            designed for builders
          </h2>
          <p className="mt-5 text-[18px] text-[#b4b4bb] sm:text-[20px]">
            Ship software faster with integrated primitives that just work.
          </p>
        </motion.div>

        <div className="mt-16 grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {PRIMITIVES_ITEMS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.06, ease: 'easeOut' }}
            >
              <PrimitiveIcon kind={item.icon} />
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <h3 className="text-[22px] font-normal tracking-[-0.025em] text-white sm:text-[24px]">
                  {item.title}
                </h3>
                {'badge' in item && item.badge && (
                  <span className="rounded-[2px] border border-white/[0.15] px-1.5 py-0.5 font-mono text-[10px] tracking-[0.06em] text-[#b4b4bb]">
                    {item.badge}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-[16.5px] leading-[1.55] text-[#9e9ea7]">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="mt-24 border-t border-white/[0.08]" />
      </div>
    </section>
  );
}
