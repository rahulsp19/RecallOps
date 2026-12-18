import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot,
  Box,
  Check,
  ChevronDown,
  Clock,
  Database,
  GitBranch,
  Globe,
  Plus,
  Server,
  Workflow,
} from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { SERVICE_MENU_LIST, STEPS_DATA } from '../../data/landingContent';

function StepServiceIcon({ id, dark }: { id: string; dark?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${dark ? 'text-[#0b0b0c]' : 'text-[#9e9ea7]'}`;
  switch (id) {
    case 'static':
      return <Globe className={cls} />;
    case 'web':
      return <Server className={cls} />;
    case 'sandboxes':
      return <Box className={cls} />;
    case 'workflow':
      return <Workflow className={cls} />;
    case 'worker':
      return <Bot className={cls} />;
    case 'cron':
      return <Clock className={cls} />;
    default:
      return <Database className={cls} />;
  }
}

export function Steps() {
  const [selectedService, setSelectedService] = useState('web');

  return (
    <section className="border-t border-white/[0.08] py-[110px] sm:py-[140px]">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ fontSize: 'clamp(40px, 5vw, 76px)' }}
          className="font-sans font-normal leading-[1.03] tracking-[-0.045em] text-white"
        >
          Click, click, done.
        </motion.h2>

        <div className="mt-14 grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-12">
          {/* Column 1 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="flex flex-col justify-between"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#5b3cf0] text-[18px] font-medium text-white">
                {STEPS_DATA[0].number}
              </div>
              <h3 className="mt-6 text-[32px] font-normal leading-[1.15] tracking-[-0.03em] text-white sm:text-[36px]">
                {STEPS_DATA[0].title}
              </h3>
              <p className="mt-3 text-[17px] leading-[1.55] text-[#b4b4bb] sm:text-[18.5px]">
                {STEPS_DATA[0].body}
              </p>
            </div>

            <div className="mt-10 overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#111113]">
              <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#161618] px-4 py-3 text-[13.5px] text-[#b4b4bb]">
                <Plus className="h-4 w-4 text-[#9e9ea7]" />
                <span>New service</span>
              </div>
              <div className="divide-y divide-white/[0.05]">
                {SERVICE_MENU_LIST.map((item) => {
                  const active = selectedService === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedService(item.id)}
                      className={`flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-[13.5px] transition-colors ${
                        active
                          ? 'bg-[#8b7bff] font-medium text-[#0b0b0c]'
                          : 'text-[#e4e4e7] hover:bg-[#17171a]'
                      } ${item.dimmed && !active ? 'opacity-35' : ''}`}
                    >
                      <span className="flex items-center gap-2.5">
                        <StepServiceIcon id={item.id} dark={active} />
                        <span>{item.label}</span>
                      </span>
                      {item.checked && (
                        <Check
                          className={`h-4 w-4 ${
                            active ? 'text-[#0b0b0c]' : 'text-[#9e9ea7]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Column 2 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.08, ease: 'easeOut' }}
            className="flex flex-col justify-between"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#5b3cf0] text-[18px] font-medium text-white">
                {STEPS_DATA[1].number}
              </div>
              <h3 className="mt-6 text-[32px] font-normal leading-[1.15] tracking-[-0.03em] text-white sm:text-[36px]">
                {STEPS_DATA[1].title}
              </h3>
              <p className="mt-3 text-[17px] leading-[1.55] text-[#b4b4bb] sm:text-[18.5px]">
                {STEPS_DATA[1].body}
              </p>
            </div>

            <div className="mt-10 space-y-3">
              <div className="rounded-[6px] border border-white/[0.08] bg-[#111113] p-4 space-y-3">
                <div className="grid grid-cols-[110px_1fr] items-center gap-3">
                  <span className="text-[12.5px] text-[#9e9ea7]">Branch</span>
                  <div className="flex items-center gap-2 rounded-[4px] border border-white/[0.08] bg-[#161618] px-3 py-2 font-mono text-[12.5px] text-[#e4e4e7]">
                    <GitBranch className="h-3.5 w-3.5 text-[#9e9ea7]" />
                    <span>main</span>
                  </div>
                </div>
                <div className="grid grid-cols-[110px_1fr] items-center gap-3">
                  <span className="text-[12.5px] text-[#9e9ea7]">Build Command</span>
                  <div className="rounded-[4px] border border-white/[0.08] bg-[#161618] px-3 py-2 font-mono text-[12.5px] text-[#e4e4e7]">
                    npm build
                  </div>
                </div>
                <div className="grid grid-cols-[110px_1fr] items-center gap-3">
                  <span className="text-[12.5px] text-[#9e9ea7]">Start Command</span>
                  <div className="rounded-[4px] border border-white/[0.08] bg-[#161618] px-3 py-2 font-mono text-[12.5px] text-[#e4e4e7]">
                    npm start
                  </div>
                </div>
                <div className="grid grid-cols-[110px_1fr] items-center gap-3 opacity-55">
                  <span className="text-[12.5px] text-[#6b6b73]">Auto-Deploy</span>
                  <div className="flex items-center justify-between rounded-[4px] border border-white/[0.06] bg-[#141416] px-3 py-2 text-[12.5px] text-[#6b6b73]">
                    <span>On Commit</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>

              <div className="rounded-[6px] border border-white/[0.08] bg-[#0e0e10] p-4 font-mono text-[12px] leading-6 text-[#b4b4bb]">
                <div className="text-[#6b6b73]">
                  ==&gt; Running build command &lsquo;npm build&rsquo;...
                </div>
                <div className="text-[#d4d4d8]">✓ Built in 2.74s</div>
                <div>==&gt; Uploading build...</div>
                <div className="text-white">==&gt; Your site is live 🎉</div>
              </div>
            </div>
          </motion.div>

          {/* Column 3 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.16, ease: 'easeOut' }}
            className="flex flex-col justify-between"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-[2px] bg-[#5b3cf0] text-[18px] font-medium text-white">
                {STEPS_DATA[2].number}
              </div>
              <h3 className="mt-6 text-[32px] font-normal leading-[1.15] tracking-[-0.03em] text-white sm:text-[36px]">
                {STEPS_DATA[2].title}
              </h3>
              <p className="mt-3 text-[17px] leading-[1.55] text-[#b4b4bb] sm:text-[18.5px]">
                {STEPS_DATA[2].body}
              </p>
            </div>

            <div className="mt-10 space-y-3">
              <div className="px-1 font-mono text-[12px] leading-6">
                <div className="text-[#6b6b73]">
                  ~/site $ git commit -am &quot;Final tweaks&quot;
                </div>
                <div className="text-[#7c7c85]">[main 4f2c9ab] Final tweaks</div>
                <div className="text-[#a99bff]">~/site $ git push</div>
              </div>

              <div className="overflow-hidden rounded-[6px] border border-white/[0.08] bg-[#111113]">
                <div className="border-b border-white/[0.08] p-4">
                  <div className="flex items-center gap-2 text-[13px] text-[#e4e4e7]">
                    <FaGithub className="h-4 w-4 text-white" />
                    <span className="font-medium">username / your-repo</span>
                    <GitBranch className="ml-1 h-3.5 w-3.5 text-[#9e9ea7]" />
                    <span className="font-mono text-[12px] text-[#b4b4bb]">main</span>
                  </div>
                  <div className="mt-1 text-[12.5px] text-[#a99bff]">
                    https://yourwebsite.com
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {[
                    { title: 'Automatic Deploy live: Final tweaks', time: '1:20:50 PM' },
                    { title: "Automatic Deploy live: Fix Claude's code", time: '1:20:42 PM' },
                    { title: 'Manual Deploy live', time: '9:50:12 AM' },
                  ].map((dep) => (
                    <div key={dep.title} className="flex items-start gap-3 px-4 py-3">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2ecc8f] text-[#0b0b0c]">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <div>
                        <div className="text-[13px] text-[#e4e4e7]">{dep.title}</div>
                        <div className="font-mono text-[11px] text-[#6b6b73]">
                          {dep.time}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
