import { motion } from 'framer-motion';
import {
  ChevronRight,
  FileCheck2,
  LockKeyhole,
  MonitorCheck,
  Shield,
  Users,
  Workflow,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SECURITY_ITEMS } from '../../data/landingContent';

function SecurityIcon({ kind }: { kind: string }) {
  const cls = 'h-7 w-7 text-[#a99bff] stroke-[1.5]';
  switch (kind) {
    case 'workflow':
      return <Workflow className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'fileCheck':
      return <FileCheck2 className={cls} />;
    case 'monitorCheck':
      return <MonitorCheck className={cls} />;
    case 'lockKey':
      return <LockKeyhole className={cls} />;
    default:
      return <Users className={cls} />;
  }
}

export function Security() {
  return (
    <section id="security" className="pb-[110px] sm:pb-[140px]">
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
            Stay secure and resilient
            <br />
            by default
          </h2>
          <p className="mt-5 text-[18px] text-[#b4b4bb] sm:text-[20px]">
            Build products, not compliance.
          </p>
        </motion.div>

        <div className="mt-16 grid grid-cols-1 gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {SECURITY_ITEMS.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.5, delay: idx * 0.07, ease: 'easeOut' }}
            >
              <SecurityIcon kind={item.icon} />
              <h3 className="mt-5 text-[22px] font-normal tracking-[-0.025em] text-white sm:text-[24px]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-[16.5px] leading-[1.55] text-[#9e9ea7]">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap items-center gap-3.5">
          <Link
            to="/memory-bank"
            className="group inline-flex h-[48px] items-center gap-2 rounded-[2px] bg-white px-6 text-[15px] font-medium text-[#0b0b0c] transition-colors hover:bg-[#e5e5e7]"
          >
            <span>Trust center</span>
            <ChevronRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-[3px]" />
          </Link>

          <Link
            to="/integrations"
            className="inline-flex h-[48px] items-center rounded-[2px] border border-white/80 bg-transparent px-6 text-[15px] font-medium text-white transition-colors hover:border-white hover:bg-white/[0.06]"
          >
            HIPAA on RecallOps
          </Link>
        </div>
      </div>
    </section>
  );
}
