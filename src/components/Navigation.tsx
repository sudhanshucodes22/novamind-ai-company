import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, User } from 'lucide-react';
import type { PageRoute } from './SubPages';
import type { AgentId } from '../data/agents';
import { postResetBackend } from '../services/api';

export const BRAND_NAME = 'NovaMind';

interface NavigationProps {
  activePage?: PageRoute;
  activeAgentId?: AgentId;
  onGetStarted?: () => void;
  onNavigate?: (path: string) => void;
  onNavigateHome?: () => void;
  onOpenOrchestrator?: () => void;
}

const NAV_LINKS: Array<{
  id: Exclude<PageRoute, 'workspace'>;
  label: string;
  href: string;
}> = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'ai-workforce', label: 'AI Workforce', href: '/ai-workforce' },
  { id: 'how-it-works', label: 'How It Works', href: '/how-it-works' },
  { id: 'about', label: 'About', href: '/about' },
];

export default function Navigation({
  activePage = 'home',
  activeAgentId,
  onGetStarted,
  onNavigate,
  onNavigateHome,
  onOpenOrchestrator,
}: NavigationProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleResetDemoClick = async () => {
    if (isResetting) return;
    if (!confirmReset) {
      setConfirmReset(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setConfirmReset(false);
        resetTimerRef.current = null;
      }, 3500);
      return;
    }

    setIsResetting(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    await postResetBackend();
    window.location.assign('/');
  };

  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => window.removeEventListener('scroll', updateScroll);
  }, []);

  const isOrchestratorView =
    activePage === 'workspace' && activeAgentId === 'orchestrator';

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (href === '/' && onNavigateHome) {
      e.preventDefault();
      onNavigateHome();
    } else if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-[#060608]/82 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.65)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div
        className={`max-w-[1400px] mx-auto px-6 sm:px-10 md:px-14 flex items-center justify-between gap-4 transition-[padding] duration-300 ${
          isScrolled ? 'py-3.5' : 'py-5'
        }`}
      >
        {/* Brand Logo with Sculpted 4-point Amber Star Mark */}
        <a
          href="/"
          onClick={(e) => handleNavClick(e, '/')}
          className="group flex items-center space-x-3 text-chalk-50 no-underline focus:outline-none shrink-0"
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="shrink-0 drop-shadow-[0_0_12px_rgba(224,125,56,0.65)] transition-transform duration-300 group-hover:scale-105"
          >
            <path
              d="M14 1.5C14.8 9.2 18.8 13.2 26.5 14C18.8 14.8 14.8 18.8 14 26.5C13.2 18.8 9.2 14.8 1.5 14C9.2 13.2 13.2 9.2 14 1.5Z"
              fill="url(#novaStarGrad)"
            />
            <defs>
              <linearGradient
                id="novaStarGrad"
                x1="3"
                y1="3"
                x2="25"
                y2="25"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#FFF7ED" />
                <stop offset="0.45" stopColor="#F29C50" />
                <stop offset="1" stopColor="#C86D2D" />
              </linearGradient>
            </defs>
          </svg>
          <div className="flex flex-col leading-none">
            <span className="font-display text-[20px] font-semibold tracking-tight text-white">
              {BRAND_NAME}
            </span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.15em] text-amber-bright/85 mt-1">
              AI Company OS
            </span>
          </div>
        </a>

        {/* Centered Highlighted Floating Glass Navigation Capsule */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center space-x-1.5 px-2 py-1.5 rounded-full bg-white/[0.032] border border-white/[0.085] backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              activePage === item.id ||
              (activePage === 'workspace' && item.id === 'ai-workforce');
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className={`relative px-4 py-1.5 rounded-full font-display text-[14.5px] tracking-[-0.015em] transition-all duration-200 ${
                  isActive
                    ? 'bg-amber-glow/[0.16] text-white font-semibold border border-amber-glow/45 shadow-[0_0_18px_rgba(224,125,56,0.22)]'
                    : 'text-chalk-200 hover:text-white hover:bg-white/[0.07] font-medium border border-transparent'
                }`}
              >
                <span className="inline-flex items-center space-x-2">
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-bright shadow-[0_0_8px_#F29C50]" />
                  )}
                  <span>{item.label}</span>
                </span>
              </a>
            );
          })}
        </nav>

        {/* Right Status Pill + Highlighted Founder Mode / CTA */}
        <div className="flex items-center space-x-3 shrink-0">
          <div className="hidden lg:inline-flex items-center space-x-2 px-4 py-2 rounded-full bg-white/[0.045] border border-white/[0.1] text-[13px] text-chalk-100 font-body font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span>
              {isOrchestratorView ? '6 Specialists Online' : '07 Agents Online'}
            </span>
          </div>

          {activePage === 'workspace' ? (
            <>
              <button
                id="nav-reset-demo-btn"
                type="button"
                disabled={isResetting}
                onClick={handleResetDemoClick}
                title="Clear SQLite threads, deliverables, and shared objective for a fresh demo"
                className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full text-[12.5px] font-display font-semibold border transition-all cursor-pointer disabled:opacity-50 ${
                  confirmReset
                    ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/55 text-rose-200 shadow-[0_0_16px_rgba(244,63,94,0.25)]'
                    : 'bg-white/[0.045] hover:bg-white/[0.09] border-white/[0.12] text-chalk-200 hover:text-white'
                }`}
              >
                <RotateCcw className={`w-3.5 h-3.5 ${confirmReset ? 'text-rose-300' : 'text-amber-bright'}`} />
                <span>
                  {isResetting
                    ? 'Resetting...'
                    : confirmReset
                      ? 'Confirm Reset?'
                      : 'Reset Demo'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onOpenOrchestrator?.()}
                className="inline-flex items-center space-x-2 px-5 py-2 rounded-full text-[13.5px] font-display font-semibold bg-amber-glow/[0.14] hover:bg-amber-glow/[0.24] border border-amber-glow/50 text-white shadow-[0_0_20px_rgba(224,125,56,0.2)] transition-all"
              >
                <User className="w-3.5 h-3.5 text-amber-bright" />
                <span>Founder Mode</span>
              </button>
            </>
          ) : (
            <a
              href={activePage === 'home' ? '#founder-command' : '/#founder-command'}
              onClick={(e) => {
                if (onGetStarted) {
                  e.preventDefault();
                  onGetStarted();
                }
              }}
              className="group inline-flex items-center space-x-2 px-5 py-2 rounded-full text-[13.5px] font-display font-semibold bg-gradient-to-r from-amber-glow/[0.22] via-amber-glow/[0.14] to-white/[0.06] hover:from-amber-glow hover:to-amber-bright border border-amber-glow/55 text-white hover:text-graphite-950 shadow-[0_0_24px_rgba(224,125,56,0.24)] transition-all duration-200"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 text-amber-bright group-hover:text-graphite-950 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
          )}
        </div>
      </div>

      {/* Compact Highlighted Mobile Navigation Row */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden max-w-[1400px] mx-auto px-6 pb-3 flex flex-wrap items-center gap-2 font-display text-[13px]"
      >
        {NAV_LINKS.map((item) => {
          const isActive =
            activePage === item.id ||
            (activePage === 'workspace' && item.id === 'ai-workforce');
          return (
            <a
              key={item.id}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className={`px-3 py-1 rounded-full transition-colors border ${
                isActive
                  ? 'bg-amber-glow/[0.16] border-amber-glow/45 text-white font-semibold'
                  : 'bg-white/[0.03] border-white/[0.07] text-chalk-200 hover:text-white font-medium'
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}
