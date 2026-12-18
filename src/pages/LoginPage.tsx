import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  GitBranch,
  Info,
  ShieldCheck,
} from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const { user, signInWithGithub } = useAuth();

  const [step, setStep] = useState<'provider' | 'authorize' | 'authorizing'>(
    'provider',
  );
  const [handle, setHandle] = useState(user?.login ?? '');
  const [errorMsg, setErrorMsg] = useState('');

  const cleanHandle = handle.trim().replace(/^@/, '');

  const handleContinueGithub = (e?: FormEvent) => {
    e?.preventDefault();
    if (!cleanHandle) {
      setErrorMsg('Please enter a GitHub username to continue.');
      return;
    }
    setErrorMsg('');
    setStep('authorize');
  };

  const handleAuthorize = () => {
    const finalHandle = cleanHandle || 'demo-user';
    setStep('authorizing');
    window.setTimeout(() => {
      signInWithGithub(finalHandle);
      navigate('/war-room');
    }, 650);
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#0b0b0c] px-4 py-12 text-white">
      {/* Background Subtle Grid + Violet Glow */}
      <div
        aria-hidden="true"
        className="landing-grid-bg pointer-events-none fixed inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[55%]"
        style={{
          background:
            'radial-gradient(60% 90% at 50% 110%, rgba(91,60,240,0.32) 0%, rgba(42,20,112,0.18) 55%, transparent 100%)',
        }}
      />

      {/* Back Link */}
      <div className="relative z-10 mb-5 w-full max-w-[430px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-[#9e9ea7] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to RecallOps</span>
        </Link>
      </div>

      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[430px] overflow-hidden rounded-[6px] border border-white/[0.1] bg-[#111113] shadow-2xl"
      >
        {/* Top Small Demo Disclaimer */}
        <div className="flex items-center gap-2 border-b border-white/[0.08] bg-[#2a1470]/45 px-5 py-2 text-[11px] text-[#d8b4fe]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#a99bff]" />
          <span>
            Demo login only — not an actual GitHub OAuth authentication.
          </span>
        </div>

        <div className="p-7">
          {step === 'provider' && (
            <form onSubmit={handleContinueGithub}>
              <div className="flex items-center gap-2.5">
                <img
                  src="/logos/recallops.svg"
                  alt="RecallOps"
                  className="h-6 w-6"
                />
                <span className="text-[20px] font-medium tracking-[-0.03em] text-white">
                  RecallOps
                </span>
              </div>

              <h1 className="mt-5 text-[24px] font-normal tracking-[-0.03em] text-white">
                Sign in to your workspace
              </h1>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#9e9ea7]">
                Enter any GitHub username below to preview the War Room, linked
                repos, and Hindsight memory bank.
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="github-username-input"
                    className="font-mono text-[11px] tracking-[0.05em] text-[#b4b4bb] uppercase"
                  >
                    GitHub Username
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setHandle('rahulsp19');
                      setErrorMsg('');
                    }}
                    className="cursor-pointer font-mono text-[11px] text-[#a99bff] hover:underline"
                  >
                    Use @rahulsp19
                  </button>
                </div>

                <div className="relative mt-2 flex items-center">
                  <span className="pointer-events-none absolute left-3 font-mono text-[13px] text-[#6b6b73]">
                    @
                  </span>
                  <input
                    id="github-username-input"
                    type="text"
                    value={handle}
                    onChange={(e) => {
                      setHandle(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="your-github-username"
                    autoFocus
                    className="h-11 w-full rounded-[3px] border border-white/[0.12] bg-[#0d0d0f] pr-3 pl-8 font-mono text-[13.5px] text-white placeholder-[#6b6b73] focus:border-[#7a5cff] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="mt-2 text-[12px] text-[#fca5a5]">{errorMsg}</p>
                )}
              </div>

              <button
                type="submit"
                className="mt-5 flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[2px] bg-white px-5 text-[14.5px] font-medium text-[#0b0b0c] transition-colors hover:bg-[#e7e7ea]"
              >
                <FaGithub className="h-4.5 w-4.5" />
                <span>Continue with GitHub</span>
                <ChevronRight className="ml-auto h-4 w-4 text-[#6b6b73]" />
              </button>
            </form>
          )}

          {(step === 'authorize' || step === 'authorizing') && (
            <div>
              {/* GitHub OAuth Consent Header */}
              <div className="flex items-center justify-center gap-3 pb-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.15] bg-[#161618]">
                  <FaGithub className="h-6 w-6 text-white" />
                </div>
                <div className="flex items-center gap-1 text-[#6b6b73]">
                  <span className="h-1 w-1 rounded-full bg-current" />
                  <span className="h-1 w-1 rounded-full bg-current" />
                  <Check className="h-3.5 w-3.5 text-[#2ecc8f]" />
                  <span className="h-1 w-1 rounded-full bg-current" />
                  <span className="h-1 w-1 rounded-full bg-current" />
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#5b3cf0]/60 bg-[#2a1470]/60">
                  <img
                    src="/logos/recallops.svg"
                    alt="RecallOps"
                    className="h-5 w-5"
                  />
                </div>
              </div>

              <h2 className="text-center text-[20px] font-medium tracking-[-0.02em] text-white">
                Authorize RecallOps
              </h2>
              <p className="mt-1 text-center font-mono text-[12px] text-[#9e9ea7]">
                Signed in as <span className="text-white">@{cleanHandle}</span>
              </p>

              {/* Editable Handle Box */}
              <div className="mt-5 rounded-[4px] border border-white/[0.08] bg-[#161618] p-3.5">
                <label
                  htmlFor="demo-gh-handle"
                  className="block font-mono text-[10.5px] tracking-[0.06em] text-[#9e9ea7] uppercase"
                >
                  GitHub Account
                </label>
                <div className="mt-2 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-[#5b3cf0]/30 font-mono text-[12px] font-semibold text-white uppercase">
                    {(cleanHandle || 'GH').slice(0, 2)}
                  </span>
                  <input
                    id="demo-gh-handle"
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    disabled={step === 'authorizing'}
                    placeholder="your-github-username"
                    className="h-9 flex-1 rounded-[3px] border border-white/[0.1] bg-[#0d0d0f] px-3 font-mono text-[13px] text-white focus:border-[#7a5cff] focus:outline-none"
                  />
                </div>
              </div>

              {/* OAuth Scopes */}
              <div className="mt-4 space-y-2.5 rounded-[4px] border border-white/[0.08] bg-[#0e0e10] p-3.5 text-[12.5px]">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2ecc8f]" />
                  <div>
                    <div className="font-medium text-white">
                      Personal user profile{' '}
                      <span className="font-mono text-[11px] text-[#a99bff]">
                        read:user
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[#9e9ea7]">
                      Display your handle in War Room approvals.
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 border-t border-white/[0.06] pt-2.5">
                  <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-[#a99bff]" />
                  <div>
                    <div className="font-medium text-white">
                      Repositories &amp; ConfigMaps{' '}
                      <span className="font-mono text-[11px] text-[#a99bff]">
                        repo
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[#9e9ea7]">
                      Inspect YAML diffs and apply verified immunity patches.
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  disabled={step === 'authorizing'}
                  onClick={() => setStep('provider')}
                  className="h-11 flex-1 cursor-pointer rounded-[2px] border border-white/[0.14] bg-transparent text-[13.5px] font-medium text-[#e4e4e7] transition-colors hover:border-white/[0.3] hover:text-white disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={step === 'authorizing'}
                  onClick={handleAuthorize}
                  className="h-11 flex-[1.5] cursor-pointer rounded-[2px] bg-[#2ea043] text-[13.5px] font-medium text-white transition-colors hover:bg-[#3fb950] disabled:opacity-75"
                >
                  {step === 'authorizing'
                    ? 'Authorizing...'
                    : 'Authorize RecallOps'}
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
