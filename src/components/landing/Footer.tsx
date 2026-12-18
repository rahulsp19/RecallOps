import { FaGithub, FaXTwitter } from 'react-icons/fa6';
import { Link } from 'react-router-dom';
import { FOOTER_COLUMNS } from '../../data/landingContent';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0b0b0c] py-16">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-[90px]">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[260px_1fr]">
          {/* Brand Column */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <img
                src="/logos/recallops.svg"
                alt="RecallOps"
                className="h-6 w-6"
              />
              <span className="text-[20px] font-medium tracking-[-0.03em]">
                RecallOps
              </span>
            </Link>
            <p className="mt-3 text-[13.5px] leading-relaxed text-[#9e9ea7]">
              Self-learning SRE and runbook immunity backed by persistent
              Hindsight memory.
            </p>

            <Link
              to="/targets"
              className="mt-5 inline-flex items-center gap-2 rounded-[3px] border border-white/[0.08] bg-[#111113] px-3 py-1.5 text-[12px] text-[#e4e4e7] transition-colors hover:border-white/[0.18]"
            >
              <span className="h-2 w-2 rounded-full bg-[#2ecc8f]" />
              <span>All systems operational</span>
            </Link>
          </div>

          {/* 5 Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <div className="text-[13px] font-medium text-white">
                  {col.heading}
                </div>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.label}>
                      {item.href.startsWith('#') ? (
                        <a
                          href={item.href}
                          className="text-[13.5px] text-[#9e9ea7] transition-colors hover:text-white"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          to={item.href}
                          className="text-[13.5px] text-[#9e9ea7] transition-colors hover:text-white"
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-7 text-[13px] text-[#6b6b73]">
          <span>© 2026 RecallOps, Inc. All rights reserved.</span>
          <div className="flex items-center gap-4 text-[#9e9ea7]">
            <a
              href="https://github.com/rahulsp19/RecallOps"
              target="_blank"
              rel="noreferrer"
              aria-label="RecallOps on GitHub"
              className="transition-colors hover:text-white"
            >
              <FaGithub className="h-4 w-4" />
            </a>
            <a
              href="#final-cta"
              aria-label="RecallOps on X"
              className="transition-colors hover:text-white"
            >
              <FaXTwitter className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
