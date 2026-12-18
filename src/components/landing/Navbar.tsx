import { useEffect, useState } from 'react';
import * as NavigationMenu from '@radix-ui/react-navigation-menu';
import { ChevronDown, Menu, X } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LANDING_NAV_DROPDOWNS } from '../../data/landingContent';

export function Navbar() {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-colors duration-200 ${
        scrolled
          ? 'border-b border-white/[0.08] bg-[#0b0b0c]/80 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[74px] max-w-[1720px] items-center justify-between px-4 sm:px-6 lg:px-[90px]">
        {/* Left: Logo + Nav Links */}
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
          >
            <img
              src="/logos/recallops.svg"
              alt="RecallOps logo mark"
              className="h-7 w-7 shrink-0"
            />
            <span className="text-[26px] font-medium tracking-[-0.04em] text-white">
              RecallOps
            </span>
          </Link>

          <NavigationMenu.Root className="relative hidden lg:flex">
            <NavigationMenu.List className="flex items-center gap-1">
              {LANDING_NAV_DROPDOWNS.map((group) => (
                <NavigationMenu.Item key={group.label}>
                  <NavigationMenu.Trigger className="group inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-3 py-2 text-[14.5px] font-normal text-[#e4e4e7] transition-colors hover:bg-[#17171a] hover:text-white data-[state=open]:bg-[#17171a] data-[state=open]:text-white">
                    <span>{group.label}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-[#9e9ea7] transition-transform duration-150 group-data-[state=open]:rotate-180" />
                  </NavigationMenu.Trigger>

                  <NavigationMenu.Content className="absolute top-full left-0 mt-2 w-[340px] rounded-[6px] border border-white/[0.08] bg-[#111113] p-2 shadow-2xl">
                    <div className="space-y-1">
                      {group.items.map((item) => (
                        <Link
                          key={item.title}
                          to={item.href}
                          className="block rounded-[4px] p-2.5 transition-colors hover:bg-[#17171a]"
                        >
                          <div className="text-[13.5px] font-medium text-white">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-[12px] leading-snug text-[#9e9ea7]">
                            {item.description}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </NavigationMenu.Content>
                </NavigationMenu.Item>
              ))}

              <NavigationMenu.Item>
                <Link
                  to="/integrations"
                  className="inline-flex rounded-[4px] px-3 py-2 text-[14.5px] font-normal text-[#e4e4e7] transition-colors hover:bg-[#17171a] hover:text-white"
                >
                  Docs
                </Link>
              </NavigationMenu.Item>

              <NavigationMenu.Item>
                <a
                  href="#final-cta"
                  className="inline-flex rounded-[4px] px-3 py-2 text-[14.5px] font-normal text-[#e4e4e7] transition-colors hover:bg-[#17171a] hover:text-white"
                >
                  Pricing
                </a>
              </NavigationMenu.Item>
            </NavigationMenu.List>
          </NavigationMenu.Root>
        </div>

        {/* Right: Sign in / GitHub + Dashboard CTA */}
        <div className="hidden items-center gap-5 lg:flex">
          {user ? (
            <Link
              to="/war-room"
              className="inline-flex items-center gap-2 rounded-[3px] border border-white/[0.12] bg-[#141416] px-3 py-1.5 font-mono text-[12.5px] text-[#e4e4e7] transition-colors hover:border-white/[0.25] hover:text-white"
            >
              <FaGithub className="h-3.5 w-3.5 text-white" />
              <span>@{user.login}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-[14.5px] font-normal text-[#e4e4e7] transition-colors hover:text-white"
            >
              <FaGithub className="h-4 w-4" />
              <span>Sign in</span>
            </Link>
          )}
          <Link
            to={user ? '/war-room' : '/login'}
            className="inline-flex h-[40px] items-center justify-center rounded-[2px] bg-white px-5 text-[14.5px] font-medium text-[#0b0b0c] transition-colors hover:bg-[#e5e5e7]"
          >
            Dashboard
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[4px] border border-white/[0.08] bg-[#111113] text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/[0.08] bg-[#0b0b0c] px-4 py-5 lg:hidden">
          <div className="space-y-4">
            {LANDING_NAV_DROPDOWNS.map((group) => (
              <div key={group.label}>
                <div className="mb-1.5 text-[12px] font-medium tracking-wide text-[#6b6b73] uppercase">
                  {group.label}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <Link
                      key={item.title}
                      to={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-[4px] px-2.5 py-2 text-[14px] text-[#e4e4e7] hover:bg-[#17171a]"
                    >
                      {item.title}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-2.5 border-t border-white/[0.08] pt-4">
              <Link
                to="/integrations"
                onClick={() => setMobileOpen(false)}
                className="text-[14px] text-[#e4e4e7]"
              >
                Docs
              </Link>
              <Link
                to="/targets"
                onClick={() => setMobileOpen(false)}
                className="text-[14px] text-[#e4e4e7]"
              >
                Migrate to RecallOps
              </Link>
              <Link
                to={user ? '/war-room' : '/login'}
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-[2px] bg-white px-5 text-[14px] font-medium text-[#0b0b0c]"
              >
                {user ? `Dashboard (@${user.login})` : 'Sign in with GitHub'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
