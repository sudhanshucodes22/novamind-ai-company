import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { BRAND_NAME } from './Navigation';
import { AmbientParticleField } from './Scene3D';
import { useCompany } from '../context/CompanyContext';
import { AGENTS, SPECIALIST_AGENTS, type AgentId } from '../data/agents';
import LivingWorkforceSection from './LivingWorkforceSection';
import AgentMotif from './AgentMotif';
import { useWorkspaceTransition } from './WorkspaceTransition';

gsap.registerPlugin(ScrollTrigger);

export type PageRoute =
  | 'home'
  | 'ai-workforce'
  | 'how-it-works'
  | 'about'
  | 'workspace';

type StageAccentKey = 'amber' | 'cyan' | 'emerald' | 'coral';

const STAGE_ACCENTS: Record<
  StageAccentKey,
  {
    hex: string;
    glow: string;
    pillClass: string;
    subtitleClass: string;
    ringClass: string;
    coreDotClass: string;
  }
> = {
  amber: {
    hex: '#F5A453',
    glow: 'rgba(245, 164, 83, 0.42)',
    pillClass: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    subtitleClass: 'text-amber-300',
    ringClass: 'border-amber-400',
    coreDotClass: 'bg-amber-300',
  },
  cyan: {
    hex: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.42)',
    pillClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
    subtitleClass: 'text-sky-300',
    ringClass: 'border-sky-400',
    coreDotClass: 'bg-sky-300',
  },
  emerald: {
    hex: '#34D399',
    glow: 'rgba(52, 211, 153, 0.42)',
    pillClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    subtitleClass: 'text-emerald-300',
    ringClass: 'border-emerald-400',
    coreDotClass: 'bg-emerald-300',
  },
  coral: {
    hex: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.45)',
    pillClass: 'bg-orange-500/15 border-orange-400/40 text-orange-300',
    subtitleClass: 'text-orange-300',
    ringClass: 'border-orange-400',
    coreDotClass: 'bg-orange-300',
  },
};

const STORY_STAGES: Array<{
  num: string;
  accent: StageAccentKey;
  side: 'left' | 'right';
  badge: string;
  headline: string;
  subtitle: string;
  narrative: string;
  highlight: string;
  ghostLabel: string;
}> = [
  {
    num: '01',
    accent: 'amber',
    side: 'left',
    badge: 'STAGE 01 // FOUNDER INTENT',
    headline: 'DEFINE YOUR GOAL',
    subtitle: 'PLAIN-ENGLISH BRIEF · ZERO SETUP',
    narrative:
      'Share one clear company goal from the homepage or brief any specialist directly. No complex prompts or multi-tool setup needed.',
    highlight: 'one clear company goal',
    ghostLabel: 'INTENT',
  },
  {
    num: '02',
    accent: 'cyan',
    side: 'right',
    badge: 'STAGE 02 // AI CEO ORCHESTRATION',
    headline: 'AUTOMATIC DELEGATION',
    subtitle: 'SMART BREAKDOWN · 6 CONNECTED MINDS',
    narrative:
      'Your AI CEO breaks the objective into clear milestones and assigns parallel tasks across Research, Engineering, Marketing, Finance, HR, and Operations.',
    highlight: 'parallel tasks across Research, Engineering, Marketing, Finance, HR, and Operations',
    ghostLabel: 'ORCHESTRATION',
  },
  {
    num: '03',
    accent: 'emerald',
    side: 'left',
    badge: 'STAGE 03 // PARALLEL EXECUTION',
    headline: 'DEPARTMENTS BUILD LIVE',
    subtitle: 'DEDICATED WORKSPACES · SHARED CONTEXT',
    narrative:
      'Every specialist executes inside their own workspace—producing competitor research, architecture blueprints, launch plans, and runway models in sync.',
    highlight: 'competitor research, architecture blueprints, launch plans, and runway models',
    ghostLabel: 'EXECUTION',
  },
  {
    num: '04',
    accent: 'coral',
    side: 'right',
    badge: 'STAGE 04 // FOUNDER SIGN-OFF',
    headline: 'INSPECT & APPROVE',
    subtitle: 'MARKDOWN DELIVERABLES · ONE-CLICK CONTROL',
    narrative:
      'Review every finished deliverable, download clean Markdown reports, and approve or reject high-impact launch decisions before anything ships.',
    highlight: 'download clean Markdown reports',
    ghostLabel: 'SIGN-OFF',
  },
];

function renderHighlightedNarrative(
  text: string,
  highlight: string,
  accentHex: string
) {
  const idx = text.indexOf(highlight);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const after = text.slice(idx + highlight.length);
  return (
    <>
      {before}
      <span
        style={{ textDecorationColor: `${accentHex}70` }}
        className="text-white font-semibold underline underline-offset-4 decoration-2"
      >
        {highlight}
      </span>
      {after}
    </>
  );
}

function SubPageFooter() {
  const { exitWorkspace } = useWorkspaceTransition();
  return (
    <footer className="max-w-[1400px] w-full mx-auto px-6 sm:px-10 md:px-14 pt-12 pb-16 hairline-border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="flex items-center space-x-3 text-xs text-chalk-400 font-body">
        <span className="font-display font-medium text-chalk-200">{BRAND_NAME}</span>
        <span>—</span>
        <span>Autonomous AI Startup Platform</span>
      </div>
      <button
        type="button"
        onClick={() => exitWorkspace('/')}
        className="inline-flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-body font-medium bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] hover:border-amber-glow/45 text-chalk-100 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-amber-glow" />
        <span>Back to Home</span>
      </button>
    </footer>
  );
}

const ROLE_ACCENT_STYLES: Record<
  AgentId,
  { hex: string; glow: string; pillClass: string; textClass: string }
> = {
  orchestrator: {
    hex: '#F5A453',
    glow: 'rgba(245, 164, 83, 0.36)',
    pillClass: 'bg-amber-500/15 border-amber-400/45 text-amber-300',
    textClass: 'text-amber-bright',
  },
  researcher: {
    hex: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.36)',
    pillClass: 'bg-sky-500/15 border-sky-400/45 text-sky-300',
    textClass: 'text-sky-300',
  },
  engineer: {
    hex: '#818CF8',
    glow: 'rgba(129, 140, 248, 0.36)',
    pillClass: 'bg-indigo-500/15 border-indigo-400/45 text-indigo-300',
    textClass: 'text-indigo-300',
  },
  marketing: {
    hex: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.36)',
    pillClass: 'bg-orange-500/15 border-orange-400/45 text-orange-300',
    textClass: 'text-orange-300',
  },
  finance: {
    hex: '#34D399',
    glow: 'rgba(52, 211, 153, 0.36)',
    pillClass: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
    textClass: 'text-emerald-300',
  },
  hr: {
    hex: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.36)',
    pillClass: 'bg-purple-500/15 border-purple-400/45 text-purple-300',
    textClass: 'text-purple-300',
  },
  operations: {
    hex: '#2DD4BF',
    glow: 'rgba(45, 212, 191, 0.36)',
    pillClass: 'bg-teal-500/15 border-teal-400/45 text-teal-300',
    textClass: 'text-teal-300',
  },
};

/**
 * AI WORKFORCE STANDALONE PAGE
 * Features the interactive Living AI Workforce constellation hub at top,
 * followed by a 2-column Interactive Executive Role Dossier of all 7 canonical roles.
 */
export function AIWorkforcePage() {
  const [selectedId, setSelectedId] = useState<AgentId>('orchestrator');
  const dossierSectionRef = useRef<HTMLElement | null>(null);
  const { agentStates } = useCompany();
  const { openAgentWorkspace } = useWorkspaceTransition();

  useLayoutEffect(() => {
    const sec = dossierSectionRef.current;
    if (!sec) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const target = sec.querySelector<HTMLElement>('.wf-dossier-reveal');
      if (!target) return;
      gsap.fromTo(
        target,
        { autoAlpha: 0, y: 28 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: sec,
            start: 'top 88%',
            toggleActions: 'play none none reverse',
            invalidateOnRefresh: true,
          },
        }
      );
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(sec.querySelectorAll('.wf-dossier-reveal'), {
        autoAlpha: 1,
        y: 0,
      });
    });

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, []);

  const selectedAgent =
    AGENTS.find((a) => a.agentId === selectedId) ?? AGENTS[0];
  const liveState = agentStates[selectedAgent.agentId];
  const accent = ROLE_ACCENT_STYLES[selectedAgent.agentId];
  const isBusy =
    liveState.status === 'working' || liveState.status === 'assigned';

  return (
    <div className="relative z-10 flex-1 flex flex-col justify-between">
      {/* Interactive Spatial Constellation Hub */}
      <LivingWorkforceSection isStandalonePage />

      {/* 2-Column Interactive Executive Role Dossier */}
      <section
        id="role-specifications"
        ref={dossierSectionRef}
        className="max-w-[1400px] mx-auto w-full px-6 sm:px-10 md:px-14 pt-6 pb-24"
      >
        <div className="wf-dossier-reveal space-y-12">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-amber-glow/12 border border-amber-glow/35 font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-amber-bright">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-bright shadow-[0_0_8px_#F29C50]" />
              <span>// Role Specifications · 01 — 07</span>
            </div>

            <h2 className="font-display font-extrabold text-[34px] sm:text-[46px] lg:text-[54px] leading-[1.06] tracking-[-0.032em] text-white">
              Department mandates &amp;{' '}
              <span className="hero-headline-amber">workspace access.</span>
            </h2>

            <p className="font-body text-[16.5px] sm:text-[18px] text-chalk-200 leading-[1.65]">
              Select any of the seven autonomous minds below to inspect their
              full mandate, live assignment, and launch directly into their
              dedicated workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            {/* LEFT COLUMN: TACTILE 7-ROLE SELECTOR RAIL */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {AGENTS.map((emp) => {
                const isSelected = selectedId === emp.agentId;
                const rowAccent = ROLE_ACCENT_STYLES[emp.agentId];

                return (
                  <button
                    key={emp.agentId}
                    type="button"
                    onClick={() => setSelectedId(emp.agentId)}
                    aria-pressed={isSelected}
                    style={
                      isSelected
                        ? {
                            borderColor: `${rowAccent.hex}66`,
                            boxShadow: `0 22px 46px -14px rgba(0,0,0,0.92), 0 0 28px -10px ${rowAccent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.22)`,
                          }
                        : undefined
                    }
                    className="how-cube-box rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-all duration-300 cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#090a0f] border border-white/[0.1] flex items-center justify-center shrink-0">
                      <AgentMotif
                        agentId={emp.agentId}
                        size={38}
                        active={isSelected}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] mb-0.5">
                        <span
                          className={
                            isSelected ? rowAccent.textClass : 'text-chalk-400'
                          }
                        >
                          {emp.index}
                        </span>
                        <span className="text-chalk-400 truncate">
                          {emp.department}
                        </span>
                      </div>
                      <h3 className="font-display text-[18px] sm:text-[19.5px] font-bold tracking-[-0.015em] text-white truncate">
                        {emp.name}
                      </h3>
                    </div>

                    <span
                      style={
                        isSelected
                          ? {
                              borderColor: `${rowAccent.hex}85`,
                              backgroundColor: `${rowAccent.hex}22`,
                              color: rowAccent.hex,
                            }
                          : undefined
                      }
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? ''
                          : 'border-white/[0.12] bg-white/[0.03] text-chalk-400'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* RIGHT COLUMN: MONUMENTAL 3D EXECUTIVE ROLE DOSSIER */}
            <div className="lg:col-span-7">
              <article
                style={{
                  backgroundImage: `radial-gradient(90% 65% at 88% 8%, ${accent.glow.replace('0.36', '0.16')} 0%, transparent 62%), linear-gradient(155deg, rgba(32, 33, 44, 0.96) 0%, rgba(15, 16, 22, 0.98) 52%, rgba(8, 8, 12, 0.99) 100%)`,
                  borderColor: `${accent.hex}66`,
                  boxShadow: `0 28px 64px -16px rgba(0,0,0,0.96), 0 0 42px -14px ${accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.24)`,
                }}
                className="how-cube-box rounded-2xl p-8 sm:p-10 h-full flex flex-col justify-between space-y-8 transition-all duration-500"
              >
                <div className="space-y-6">
                  {/* Top Identity Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                    <div className="w-20 h-20 rounded-2xl bg-[#08090e] border border-white/[0.12] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                      <AgentMotif
                        agentId={selectedAgent.agentId}
                        size={64}
                        active
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-lg border font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${accent.pillClass}`}
                        >
                          {selectedAgent.index} // {selectedAgent.department}
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.12] font-mono text-[10.5px] font-semibold uppercase tracking-wider text-chalk-100">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isBusy
                                ? 'bg-amber-bright animate-pulse shadow-[0_0_8px_#F29C50]'
                                : 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                            }`}
                          />
                          <span>{liveState.status}</span>
                        </span>
                      </div>

                      <h3 className="font-display text-[30px] sm:text-[38px] lg:text-[42px] font-extrabold text-white leading-[1.06] tracking-[-0.03em]">
                        {selectedAgent.name}
                      </h3>
                    </div>
                  </div>

                  <div
                    className={`font-mono text-[12.5px] sm:text-[13px] font-semibold uppercase tracking-[0.14em] ${accent.textClass}`}
                  >
                    {selectedAgent.role}
                  </div>

                  {/* Full Mandate Copy */}
                  <p className="font-body text-[17px] sm:text-[18px] text-chalk-100 leading-[1.68]">
                    {selectedAgent.description}
                  </p>

                  {/* Core Responsibilities Stack */}
                  <div className="space-y-3">
                    <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-chalk-300">
                      Core Responsibilities
                    </div>
                    <ul className="space-y-2.5">
                      {selectedAgent.responsibilities.map((item) => (
                        <li
                          key={item}
                          className="rounded-xl bg-white/[0.035] border border-white/[0.09] px-4 py-3.5 flex items-start gap-3"
                        >
                          <span className="w-5 h-5 rounded-full bg-emerald-400/18 border border-emerald-400/50 flex items-center justify-center mt-0.5 shrink-0">
                            <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                          </span>
                          <span className="font-body text-[15px] font-medium text-chalk-100 leading-snug">
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Highlighted Live Assignment Box */}
                  <div className="rounded-2xl bg-gradient-to-br from-amber-glow/[0.12] via-[#13100e] to-[#0a090d] border border-amber-glow/35 p-5 sm:p-6 space-y-2">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-bright">
                      Live Assignment · Active Context
                    </div>
                    <p className="font-body text-[15.5px] font-medium text-white leading-relaxed">
                      {liveState.currentTask || selectedAgent.currentTask}
                    </p>
                  </div>
                </div>

                {/* Footer Launch CTA Bar */}
                <div className="pt-6 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-[11.5px] text-chalk-300">
                    Workspace Route ·{' '}
                    <span className="text-white font-semibold">
                      {selectedAgent.workspaceRoute}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={(ev) =>
                      openAgentWorkspace(
                        selectedAgent.agentId,
                        ev.currentTarget
                      )
                    }
                    className="inline-flex items-center space-x-2 bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-bold text-[15px] px-7 py-3.5 rounded-full shadow-[0_8px_28px_rgba(242,156,80,0.45)] transition-all cursor-pointer"
                  >
                    <span>Enter {selectedAgent.shortName} Workspace</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <SubPageFooter />
    </div>
  );
}

/**
 * HOW IT WORKS PAGE — SCROLL-REACTIVE NEON-SPINE ZIGZAG TIMELINE
 */
export function HowItWorksPage() {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const { openAgentWorkspace } = useWorkspaceTransition();

  useLayoutEffect(() => {
    const container = timelineRef.current;
    if (!container) return;

    const mm = gsap.matchMedia();

    mm.add(
      '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
      () => {
        const fill = container.querySelector<HTMLElement>('.hiw-spine-fill');
        const bead = container.querySelector<HTMLElement>('.hiw-spine-bead');
        if (fill) {
          gsap.fromTo(
            fill,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: container,
                start: 'top 58%',
                end: 'bottom 58%',
                scrub: 0.3,
              },
            }
          );
        }
        if (bead) {
          gsap.fromTo(
            bead,
            { top: '0%' },
            {
              top: '100%',
              ease: 'none',
              scrollTrigger: {
                trigger: container,
                start: 'top 58%',
                end: 'bottom 58%',
                scrub: 0.3,
              },
            }
          );
        }

        const rows = container.querySelectorAll<HTMLElement>('.hiw-zigzag-row');
        rows.forEach((row, idx) => {
          ScrollTrigger.create({
            trigger: row,
            start: 'top 60%',
            end: 'bottom 40%',
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });

          const leftCard = row.querySelector<HTMLElement>('.hiw-card-left');
          const rightCard = row.querySelector<HTMLElement>('.hiw-card-right');
          const targetCard = leftCard ?? rightCard;
          const offsetX = leftCard ? -28 : 28;

          if (targetCard) {
            gsap.fromTo(
              targetCard,
              { autoAlpha: 0, x: offsetX },
              {
                autoAlpha: 1,
                x: 0,
                duration: 0.6,
                ease: 'power3.out',
                scrollTrigger: {
                  trigger: row,
                  start: 'top 88%',
                  toggleActions: 'play none none reverse',
                  invalidateOnRefresh: true,
                },
              }
            );
          }
        });
      }
    );

    mm.add(
      '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
      () => {
        const rows = container.querySelectorAll<HTMLElement>('.hiw-zigzag-row');
        rows.forEach((row, idx) => {
          ScrollTrigger.create({
            trigger: row,
            start: 'top 65%',
            end: 'bottom 35%',
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });

          gsap.fromTo(
            row,
            { autoAlpha: 0, y: 20 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.5,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: row,
                start: 'top 88%',
                toggleActions: 'play none none reverse',
                invalidateOnRefresh: true,
              },
            }
          );
        });
      }
    );

    mm.add('(prefers-reduced-motion: reduce)', () => {
      const fill = container.querySelector<HTMLElement>('.hiw-spine-fill');
      if (fill) gsap.set(fill, { scaleY: 1 });
      gsap.set(
        container.querySelectorAll(
          '.hiw-zigzag-row, .hiw-card-left, .hiw-card-right'
        ),
        {
          autoAlpha: 1,
          x: 0,
          y: 0,
        }
      );
    });

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, []);

  return (
    <div className="relative z-10 flex-1 flex flex-col justify-between">
      <section className="max-w-[1400px] mx-auto w-full px-6 sm:px-10 md:px-14 pt-10 pb-24">
        {/* Iconic Centered Header */}
        <div className="text-center max-w-4xl mx-auto space-y-5 mb-20 md:mb-24 animate-entrance">
          <div className="font-mono text-[13px] sm:text-[14px] font-semibold uppercase tracking-[0.26em] text-amber-bright">
            // Execution Timeline
          </div>

          <h1 className="font-display font-extrabold uppercase tracking-[0.03em] text-[46px] sm:text-[64px] lg:text-[82px] leading-[1.02]">
            <span className="hero-headline-primary">HOW IT </span>
            <span className="hero-headline-amber">WORKS</span>
          </h1>

          <p className="font-body text-[18px] sm:text-[20px] text-chalk-100 max-w-2xl mx-auto leading-[1.65]">
            Four clear stages — from{' '}
            <span className="text-white font-semibold">
              one plain-English goal
            </span>{' '}
            to finished,{' '}
            <span className="text-amber-bright font-semibold">
              founder-approved deliverables
            </span>
            .
          </p>
        </div>

        {/* Center Neon Laser Spine + Mirrored Zigzag Cards */}
        <div ref={timelineRef} className="relative max-w-[1320px] mx-auto">
          {/* Desktop Center Track + Scroll-Scrubbed Gradient Laser */}
          <div
            className="hidden md:block pointer-events-none absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-[2px] bg-white/[0.08]"
            aria-hidden="true"
          >
            <div
              className="hiw-spine-fill absolute inset-0 origin-top shadow-[0_0_16px_rgba(242,156,80,0.75)]"
              style={{
                background:
                  'linear-gradient(180deg, #F5A453 0%, #38BDF8 36%, #34D399 68%, #FB923C 100%)',
              }}
            />
            <span className="hiw-spine-bead absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.95),0_0_26px_rgba(245,164,83,0.95)]" />
          </div>

          <div className="space-y-14 md:space-y-24">
            {STORY_STAGES.map((stage, idx) => {
              const isLeft = stage.side === 'left';
              const isActive = activeIndex === idx;
              const accent = STAGE_ACCENTS[stage.accent];

              const stageCard = (
                <article
                  style={
                    isActive
                      ? {
                          backgroundImage: `radial-gradient(110% 80% at ${
                            isLeft ? '90% 10%' : '10% 10%'
                          }, ${accent.glow.replace('0.42', '0.16').replace('0.45', '0.16')} 0%, transparent 62%), linear-gradient(155deg, rgba(32, 33, 44, 0.96) 0%, rgba(15, 16, 22, 0.98) 52%, rgba(8, 8, 12, 0.99) 100%)`,
                          borderColor: `${accent.hex}75`,
                          boxShadow: `0 28px 64px -16px rgba(0,0,0,0.96), 0 0 44px -12px ${accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.26)`,
                        }
                      : undefined
                  }
                  className={`how-cube-box p-8 sm:p-10 lg:p-11 min-h-[290px] sm:min-h-[310px] flex flex-col justify-center rounded-2xl transition-all duration-500 ${
                    isLeft ? 'md:text-right' : 'text-left'
                  }`}
                >
                  <div
                    className={`inline-flex items-center px-3.5 py-1.5 rounded-lg border font-mono text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.14em] mb-5 w-fit ${
                      accent.pillClass
                    } ${isLeft ? 'md:ml-auto' : ''}`}
                  >
                    {stage.badge}
                  </div>

                  <h2
                    style={
                      isActive
                        ? {
                            color: accent.hex,
                            textShadow: `0 0 30px ${accent.glow}`,
                          }
                        : undefined
                    }
                    className="font-display text-[28px] sm:text-[34px] lg:text-[36px] xl:text-[40px] font-extrabold uppercase tracking-[-0.015em] leading-[1.08] text-white transition-colors duration-300"
                  >
                    {stage.headline}
                  </h2>

                  <div
                    className={`mt-3 font-mono text-[13px] sm:text-[13.5px] font-semibold uppercase tracking-[0.15em] ${accent.subtitleClass}`}
                  >
                    {stage.subtitle}
                  </div>

                  <p className="mt-5 font-body text-[17px] sm:text-[18.5px] text-chalk-100 leading-[1.65]">
                    {renderHighlightedNarrative(
                      stage.narrative,
                      stage.highlight,
                      accent.hex
                    )}
                  </p>
                </article>
              );

              const giantNumeral = (
                <div
                  className={`hidden md:flex flex-col justify-center select-none ${
                    isLeft
                      ? 'pl-10 items-start text-left'
                      : 'pr-10 items-end text-right'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    style={
                      isActive
                        ? {
                            color: accent.hex,
                            textShadow: `0 0 46px ${accent.glow}`,
                          }
                        : { color: 'rgba(255, 255, 255, 0.11)' }
                    }
                    className="font-display font-extrabold text-[116px] lg:text-[156px] leading-none tracking-[-0.04em] transition-all duration-500"
                  >
                    {stage.num}
                  </span>
                  <span
                    style={isActive ? { color: accent.hex } : undefined}
                    className={`font-mono text-[13px] font-semibold uppercase tracking-[0.28em] mt-2.5 transition-colors duration-500 ${
                      isActive ? '' : 'text-chalk-500'
                    }`}
                  >
                    {stage.ghostLabel}
                  </span>
                </div>
              );

              return (
                <div
                  key={stage.num}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className="hiw-zigzag-row relative grid grid-cols-1 md:grid-cols-[1fr_104px_1fr] items-center gap-6 md:gap-0"
                >
                  {/* Left Slot */}
                  <div className="md:pr-2">
                    {isLeft ? (
                      <div className="hiw-card-left">{stageCard}</div>
                    ) : (
                      giantNumeral
                    )}
                  </div>

                  {/* Center Concentric Halo Node */}
                  <div
                    className="hidden md:flex items-center justify-center relative"
                    aria-hidden="true"
                  >
                    <span
                      style={
                        isActive
                          ? {
                              boxShadow: `0 0 24px ${accent.hex}, 0 0 10px ${accent.hex}`,
                            }
                          : undefined
                      }
                      className={`relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center bg-[#07070b] transition-all duration-300 ${
                        accent.ringClass
                      } ${isActive ? 'scale-110 opacity-100' : 'opacity-45'}`}
                    >
                      <span
                        className={`w-3 h-3 rounded-full ${accent.coreDotClass}`}
                      />
                    </span>
                  </div>

                  {/* Right Slot */}
                  <div className="md:pl-2">
                    {isLeft ? (
                      giantNumeral
                    ) : (
                      <div className="hiw-card-right">{stageCard}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Clean Executive Bottom CTA */}
          <div className="mt-24 max-w-4xl mx-auto ceo-objective-card rounded-2xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em]">
                Ready to see it in action?
              </h3>
              <p className="font-body text-[16px] text-chalk-100 leading-relaxed">
                Launch the AI CEO workspace and watch your team coordinate live.
              </p>
            </div>
            <button
              type="button"
              onClick={(ev) =>
                openAgentWorkspace('orchestrator', ev.currentTarget)
              }
              className="inline-flex items-center space-x-2 shrink-0 bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-bold text-[15px] px-7 py-3.5 rounded-full shadow-[0_8px_28px_rgba(242,156,80,0.45)] transition-all cursor-pointer"
            >
              <span>Open AI CEO Workspace</span>
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </section>

      <SubPageFooter />
    </div>
  );
}

/**
 * ABOUT PAGE — FOUNDER MANIFESTO & ARCHITECTURAL BENTO
 */
const ABOUT_METRICS = [
  {
    value: '07',
    color: '#F5A453',
    glow: 'rgba(245, 164, 83, 0.38)',
    label: 'Specialized AI Minds',
    detail: '1 AI CEO + 6 dedicated departments',
  },
  {
    value: '06',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.38)',
    label: 'Purpose-Built Workspaces',
    detail: 'Real deliverables, never generic chat',
  },
  {
    value: '100%',
    color: '#34D399',
    glow: 'rgba(52, 211, 153, 0.38)',
    label: 'Founder Sign-Off Control',
    detail: 'High-impact launches wait for approval',
  },
  {
    value: '01',
    color: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.4)',
    label: 'Shared Company Memory',
    detail: 'Every department stays aligned live',
  },
] as const;

export function AboutPage() {
  const pageRef = useRef<HTMLDivElement | null>(null);
  const { openAgentWorkspace, navigatePath } = useWorkspaceTransition();

  useLayoutEffect(() => {
    const root = pageRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const blocks = root.querySelectorAll<HTMLElement>('.about-reveal');
      blocks.forEach((el) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 28 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.62,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
              invalidateOnRefresh: true,
            },
          }
        );
      });
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(root.querySelectorAll('.about-reveal'), {
        autoAlpha: 1,
        y: 0,
      });
    });

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(rafId);
      mm.revert();
    };
  }, []);

  return (
    <div
      ref={pageRef}
      className="relative z-10 flex-1 flex flex-col justify-between"
    >
      <section className="max-w-[1400px] mx-auto w-full px-6 sm:px-10 md:px-14 pt-8 sm:pt-10 pb-24">
        {/* BAND 1 — MONUMENTAL MANIFESTO HERO + AMBIENT 3D STAGE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-center mb-14">
          <div className="lg:col-span-7 space-y-6 animate-entrance">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-amber-glow/12 border border-amber-glow/35 font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-amber-bright">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-bright shadow-[0_0_8px_#F29C50]" />
              <span>// About {BRAND_NAME} · Founder Manifesto</span>
            </div>

            <h1 className="font-display font-extrabold text-[44px] sm:text-[60px] lg:text-[72px] leading-[1.03] tracking-[-0.035em] text-white">
              <span className="hero-headline-primary block">
                Ambitious companies
              </span>
              <span className="text-chalk-100">shouldn’t wait for </span>
              <span className="hero-headline-amber">headcount.</span>
            </h1>

            <p className="font-body text-[18px] sm:text-[19.5px] text-chalk-100 leading-[1.68] max-w-[46ch]">
              {BRAND_NAME} exists so a{' '}
              <span className="text-white font-semibold">
                single founder with clarity and taste
              </span>{' '}
              can research, engineer, market, budget, and operate a real
              technology company at{' '}
              <span className="text-amber-bright font-semibold">
                full startup velocity
              </span>
              .
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="how-cube-box relative h-[300px] sm:h-[360px] lg:h-[400px] rounded-2xl overflow-hidden flex items-center justify-center">
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="w-[260px] h-[260px] rounded-full bg-amber-glow/[0.08] blur-[75px]" />
              </div>

              <AmbientParticleField />

              <div className="pointer-events-none absolute bottom-4 inset-x-4 flex justify-center">
                <span className="px-4 py-1.5 rounded-full bg-[#09090d]/85 backdrop-blur-md border border-white/[0.12] font-mono text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-chalk-100 text-center">
                  01 Executive Core · 06 Departments · 100% Founder Control
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* BAND 2 — 4-TILE MANIFESTO METRIC STRIP */}
        <div className="about-reveal grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mb-16">
          {ABOUT_METRICS.map((item) => (
            <div
              key={item.label}
              className="how-cube-box p-6 rounded-2xl space-y-2.5"
            >
              <div
                style={{
                  color: item.color,
                  textShadow: `0 0 32px ${item.glow}`,
                }}
                className="font-display text-[38px] sm:text-[46px] font-extrabold leading-none tracking-[-0.03em]"
              >
                {item.value}
              </div>
              <div className="font-display text-[16px] sm:text-[17px] font-bold text-white leading-snug">
                {item.label}
              </div>
              <p className="font-body text-[13.5px] sm:text-[14px] text-chalk-200 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* BAND 3 — PILLAR 01: THE BOTTLENECK (SPLIT REALITY COMPARISON) */}
        <article className="about-reveal how-cube-box p-8 sm:p-10 lg:p-12 rounded-2xl mb-8 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-300">
              01 // The Problem
            </div>

            <h2 className="font-display text-[28px] sm:text-[38px] lg:text-[44px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white max-w-4xl">
              Great ideas stall in the gap between{' '}
              <span className="hero-headline-amber">vision and hiring.</span>
            </h2>

            <p className="font-body text-[17px] sm:text-[18.5px] text-chalk-100 leading-[1.68] max-w-3xl">
              Building a modern startup demands simultaneous depth across
              research, engineering, marketing, finance, talent, and operations.{' '}
              <span className="text-white font-semibold">
                Traditional hiring burns months of runway
              </span>{' '}
              before your product ever reaches its first customer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Traditional Startup */}
            <div className="rounded-2xl bg-[#09090d]/90 border border-white/[0.08] p-6 sm:p-7 space-y-4">
              <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-chalk-400">
                Traditional Startup
              </div>
              <ul className="space-y-3.5">
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-white/25 mt-2 shrink-0" />
                  <div>
                    <span className="font-display text-[15.5px] font-semibold text-chalk-100 block">
                      4–6 Months
                    </span>
                    <span className="font-body text-[14px] text-chalk-300">
                      Recruiting, interviewing, and onboarding lag before shipping
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-white/25 mt-2 shrink-0" />
                  <div>
                    <span className="font-display text-[15.5px] font-semibold text-chalk-100 block">
                      6+ Siloed Tools
                    </span>
                    <span className="font-body text-[14px] text-chalk-300">
                      Disconnected notes, chat threads, and lost handoff context
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-white/25 mt-2 shrink-0" />
                  <div>
                    <span className="font-display text-[15.5px] font-semibold text-chalk-100 block">
                      High Early Burn
                    </span>
                    <span className="font-body text-[14px] text-chalk-300">
                      Heavy fixed payroll overhead prior to market validation
                    </span>
                  </div>
                </li>
              </ul>
            </div>

            {/* The NovaMind Model */}
            <div className="rounded-2xl bg-gradient-to-br from-amber-glow/[0.14] via-[#15110e] to-[#0a090c] border border-amber-glow/40 p-6 sm:p-7 space-y-4 shadow-[0_0_32px_-12px_rgba(242,156,80,0.28)]">
              <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-bright">
                The {BRAND_NAME} Model
              </div>
              <ul className="space-y-3.5">
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400/60 flex items-center justify-center mt-0.5 shrink-0">
                    <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                  </span>
                  <div>
                    <span className="font-display text-[15.5px] font-bold text-white block">
                      Day-One Workforce
                    </span>
                    <span className="font-body text-[14px] text-chalk-200">
                      7 coordinated specialist minds ready the moment you type a goal
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400/60 flex items-center justify-center mt-0.5 shrink-0">
                    <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                  </span>
                  <div>
                    <span className="font-display text-[15.5px] font-bold text-white block">
                      Unified Context
                    </span>
                    <span className="font-body text-[14px] text-chalk-200">
                      AI CEO syncs every department dependency and handoff automatically
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400/60 flex items-center justify-center mt-0.5 shrink-0">
                    <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                  </span>
                  <div>
                    <span className="font-display text-[15.5px] font-bold text-white block">
                      Founder-Speed Output
                    </span>
                    <span className="font-body text-[14px] text-chalk-200">
                      Inspectable research, specs, budgets, and Markdown deliverables
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </article>

        {/* BAND 4 — PILLARS 02 & 03 (2-COLUMN ARCHITECTURAL SHOWCASE) */}
        <div className="about-reveal grid grid-cols-1 lg:grid-cols-2 gap-7 mb-10">
          {/* Left Card — 02 Architecture */}
          <article className="how-cube-box p-8 sm:p-10 rounded-2xl flex flex-col justify-between space-y-7">
            <div className="space-y-4">
              <div className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-sky-300">
                02 // Architecture
              </div>

              <h3 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.12] tracking-[-0.025em] text-white">
                Seven specialized minds,{' '}
                <span className="text-sky-300">not seven chat boxes.</span>
              </h3>

              <p className="font-body text-[16.5px] sm:text-[17.5px] text-chalk-100 leading-[1.68]">
                {BRAND_NAME} organizes autonomous intelligence into an{' '}
                <span className="text-white font-semibold">
                  AI CEO / Orchestrator
                </span>{' '}
                connected to six dedicated specialists—each with its own{' '}
                <span className="text-sky-300 font-semibold">
                  purpose-built department workspace
                </span>
                , inspectable deliverables, and transparent execution timeline.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-chalk-400">
                Jump straight into any department workspace:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SPECIALIST_AGENTS.map((spec) => (
                  <button
                    key={spec.agentId}
                    type="button"
                    onClick={(ev) =>
                      openAgentWorkspace(spec.agentId, ev.currentTarget)
                    }
                    className="px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-sky-500/15 border border-white/[0.1] hover:border-sky-400/45 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
                  >
                    <span className="font-display text-[13px] font-semibold text-chalk-100 truncate">
                      {spec.shortName}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </article>

          {/* Right Card — 03 Human Leadership */}
          <article className="how-cube-box how-cube-box-featured p-8 sm:p-10 rounded-2xl flex flex-col justify-between space-y-7">
            <div className="space-y-4">
              <div className="inline-flex items-center px-3.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 font-mono text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                03 // Human Leadership
              </div>

              <h3 className="font-display text-[26px] sm:text-[32px] font-extrabold leading-[1.12] tracking-[-0.025em] text-white">
                You remain the creative director &amp;{' '}
                <span className="hero-headline-amber">
                  final decision-maker.
                </span>
              </h3>

              <p className="font-body text-[16.5px] sm:text-[17.5px] text-chalk-100 leading-[1.68]">
                <span className="text-white font-semibold">
                  Taste, conviction, and customer empathy
                </span>{' '}
                belong to the human founder. Your AI workforce handles heavy
                operational execution so you focus on direction, review, and{' '}
                <span className="text-amber-bright font-semibold">
                  shipping work worth remembering
                </span>
                .
              </p>
            </div>

            <div className="space-y-3 pt-1">
              {[
                {
                  step: '01',
                  title: 'You Set Strategic Direction',
                  desc: 'Plain-English company objectives',
                },
                {
                  step: '02',
                  title: 'Specialists Execute in Parallel',
                  desc: 'Verified research, code & budgets',
                },
                {
                  step: '03',
                  title: 'You Inspect & Approve',
                  desc: 'One-click founder sign-off on high-impact launches',
                },
              ].map((row) => (
                <div
                  key={row.step}
                  className="rounded-xl bg-[#09080c]/75 border border-amber-glow/20 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-amber-bright shrink-0">
                      {row.step}
                    </span>
                    <span className="font-display text-[14.5px] font-semibold text-white truncate">
                      {row.title}
                    </span>
                  </div>
                  <span className="font-body text-[12.5px] text-chalk-300 hidden sm:inline shrink-0">
                    {row.desc}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </div>

        {/* BAND 5 — OPERATING PRINCIPLES ROW + CLOSING EXECUTIVE CTA */}
        <div className="about-reveal grid grid-cols-1 md:grid-cols-3 gap-5 mb-16">
          <div className="how-cube-box p-6 sm:p-7 rounded-2xl space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-glow/12 border border-amber-glow/30 flex items-center justify-center">
              <Zap className="w-5 h-5 text-amber-bright" />
            </div>
            <h4 className="font-display text-[18px] font-bold text-white">
              Zero Black-Box Magic
            </h4>
            <p className="font-body text-[14.5px] text-chalk-200 leading-relaxed">
              Every task handoff, tool stage, and status transition stays clear
              and inspectable.
            </p>
          </div>

          <div className="how-cube-box p-6 sm:p-7 rounded-2xl space-y-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/12 border border-sky-400/30 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5 text-sky-300" />
            </div>
            <h4 className="font-display text-[18px] font-bold text-white">
              Deliverables Over Chat Logs
            </h4>
            <p className="font-body text-[14.5px] text-chalk-200 leading-relaxed">
              Structured reports, specs, schedules, and exportable Markdown
              artifacts—not endless walls of chat.
            </p>
          </div>

          <div className="how-cube-box p-6 sm:p-7 rounded-2xl space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-400/30 flex items-center justify-center">
              <ShieldCheck className="w-4.5 h-4.5 text-emerald-300" />
            </div>
            <h4 className="font-display text-[18px] font-bold text-white">
              Built for Lean Founders
            </h4>
            <p className="font-body text-[14.5px] text-chalk-200 leading-relaxed">
              Move with multi-department depth before raising capital or
              expanding fixed headcount.
            </p>
          </div>
        </div>

        {/* Closing Executive CTA */}
        <div className="about-reveal max-w-4xl mx-auto ceo-objective-card rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-[-0.02em]">
              Build your company without waiting to hire.
            </h3>
            <p className="font-body text-[16px] text-chalk-100 leading-relaxed">
              Step into the AI CEO workspace or inspect all seven minds
              directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={(ev) =>
                openAgentWorkspace('orchestrator', ev.currentTarget)
              }
              className="inline-flex items-center space-x-2 bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-bold text-[14.5px] px-6 py-3.5 rounded-full shadow-[0_8px_28px_rgba(242,156,80,0.42)] transition-all cursor-pointer"
            >
              <span>Open AI CEO Workspace</span>
              <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={() => navigatePath('/ai-workforce')}
              className="inline-flex items-center space-x-2 bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.14] text-white font-display font-semibold text-[14.5px] px-5 py-3.5 rounded-full transition-colors cursor-pointer"
            >
              <span>Explore 07 Minds</span>
              <ArrowUpRight className="w-4 h-4 text-amber-bright" />
            </button>
          </div>
        </div>
      </section>

      <SubPageFooter />
    </div>
  );
}
