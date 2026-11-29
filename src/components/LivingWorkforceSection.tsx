import { useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import {
  AGENTS_BY_ID,
  type AgentConfig,
  type AgentExecutionStatus,
  type AgentId,
} from '../data/agents';
import { useCompany } from '../context/CompanyContext';
import AgentMotif from './AgentMotif';
import { useWorkspaceTransition } from './WorkspaceTransition';

gsap.registerPlugin(ScrollTrigger);

const LEFT_SPECIALIST_IDS: AgentId[] = ['researcher', 'engineer', 'marketing'];
const RIGHT_SPECIALIST_IDS: AgentId[] = ['finance', 'hr', 'operations'];

const SYNAPSE_ORDER: Record<Exclude<AgentId, 'orchestrator'>, number> = {
  researcher: 1,
  engineer: 2,
  marketing: 3,
  finance: 4,
  hr: 5,
  operations: 6,
};

const CARD_SUMMARIES: Record<AgentId, string> = {
  orchestrator:
    'Translates founder vision into coordinated, company-wide execution.',
  researcher:
    'Maps competitors, pricing wedges, and high-conviction market gaps.',
  engineer:
    'Architects, builds, tests, and ships verified production systems.',
  marketing:
    'Shapes category positioning, editorial copy, and launch campaigns.',
  finance:
    'Models operating budgets, unit margins, and multi-quarter runway.',
  hr: 'Designs lean hiring plans, role scorecards, and onboarding playbooks.',
  operations:
    'Synchronizes schedules, dependencies, and cross-team delivery.',
};

/**
 * Normalized SVG coordinates (0..1000 x 0..640) matching the 3-column spatial stage
 * so synaptic signal pathways connect the central AI CEO / Orchestrator to all 6 specialists.
 */
const SYNAPSE_PATHS: Record<
  Exclude<AgentId, 'orchestrator'>,
  { d: string; endX: number; endY: number }
> = {
  researcher: {
    d: 'M 500 320 C 415 310, 382 125, 326 112',
    endX: 326,
    endY: 112,
  },
  engineer: {
    d: 'M 500 320 C 420 320, 380 320, 326 320',
    endX: 326,
    endY: 320,
  },
  marketing: {
    d: 'M 500 320 C 415 330, 382 515, 326 528',
    endX: 326,
    endY: 528,
  },
  finance: {
    d: 'M 500 320 C 585 310, 618 125, 674 112',
    endX: 674,
    endY: 112,
  },
  hr: {
    d: 'M 500 320 C 580 320, 620 320, 674 320',
    endX: 674,
    endY: 320,
  },
  operations: {
    d: 'M 500 320 C 585 330, 618 515, 674 528',
    endX: 674,
    endY: 528,
  },
};

function getStatusBadge(status: AgentExecutionStatus) {
  switch (status) {
    case 'assigned':
      return {
        label: 'Assigned',
        dotClass: 'bg-amber-bright animate-ping',
        solidDot: 'bg-amber-bright',
        textClass: 'text-amber-bright',
      };
    case 'working':
      return {
        label: 'Active',
        dotClass: 'bg-amber-glow animate-pulse',
        solidDot: 'bg-amber-glow',
        textClass: 'text-amber-glow',
      };
    case 'completed':
      return {
        label: 'Completed',
        dotClass: '',
        solidDot: 'bg-emerald-400',
        textClass: 'text-emerald-300',
      };
    case 'failed':
      return {
        label: 'Attention',
        dotClass: '',
        solidDot: 'bg-rose-400',
        textClass: 'text-rose-300',
      };
    default:
      return {
        label: 'Ready',
        dotClass: '',
        solidDot: 'bg-slate-300/75',
        textClass: 'text-chalk-400',
      };
  }
}

function SpecialistNode({ agent }: { agent: AgentConfig }) {
  const motifWrapRef = useRef<HTMLDivElement | null>(null);
  const { agentStates, activeConnections, hoveredAgent, setHoveredAgent } =
    useCompany();
  const { openAgentWorkspace, transitioningAgentId } = useWorkspaceTransition();

  const live = agentStates[agent.agentId];
  const badge = getStatusBadge(live.status);
  const isHovered = hoveredAgent === agent.agentId;
  const isIlluminated =
    isHovered ||
    activeConnections.includes(agent.agentId) ||
    live.status === 'working' ||
    live.status === 'assigned';
  const isDimmed =
    (hoveredAgent !== null &&
      hoveredAgent !== agent.agentId &&
      hoveredAgent !== 'orchestrator') ||
    (transitioningAgentId !== null && transitioningAgentId !== agent.agentId);

  return (
    <button
      type="button"
      onMouseEnter={() => setHoveredAgent(agent.agentId)}
      onMouseLeave={() => setHoveredAgent(null)}
      onFocus={() => setHoveredAgent(agent.agentId)}
      onBlur={() => setHoveredAgent(null)}
      onClick={() => openAgentWorkspace(agent.agentId, motifWrapRef.current)}
      aria-label={`Open ${agent.name} workspace`}
      className={`group relative w-full text-left py-3.5 px-4 sm:px-5 rounded-2xl transition-all duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-glow/70 ${
        isHovered
          ? 'bg-white/[0.045] -translate-y-1 shadow-[0_20px_50px_-20px_rgba(224,125,56,0.3)]'
          : 'bg-white/[0.015] hover:bg-white/[0.032]'
      } border ${
        isIlluminated
          ? 'border-amber-glow/38'
          : 'border-white/[0.07] hover:border-white/[0.16]'
      } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
    >
      <div className="flex items-center gap-4">
        {/* Unique Kinetic Agent Motif */}
        <div
          ref={motifWrapRef}
          className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
        >
          <AgentMotif
            agentId={agent.agentId}
            size={60}
            active={isIlluminated}
          />
        </div>

        {/* Role Identity, Complete Summary & Live Status */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-medium tracking-[0.15em] uppercase text-chalk-300 group-hover:text-amber-bright transition-colors">
              {agent.index} · {agent.department}
            </span>

            <span className="inline-flex items-center space-x-1.5 font-mono text-[10.5px] font-medium uppercase tracking-wider">
              <span className="relative flex h-1.5 w-1.5">
                {badge.dotClass && (
                  <span
                    className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${badge.dotClass}`}
                  />
                )}
                <span
                  className={`relative inline-flex rounded-full h-1.5 w-1.5 ${badge.solidDot}`}
                />
              </span>
              <span className={badge.textClass}>{badge.label}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[18px] sm:text-[20px] font-semibold text-white tracking-[-0.02em] truncate">
              {agent.name}
            </h3>
            <ArrowUpRight className="w-4 h-4 text-chalk-400 group-hover:text-amber-glow shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>

          <p className="font-body text-[13px] text-chalk-300 font-normal leading-[1.48] [text-wrap:pretty]">
            {CARD_SUMMARIES[agent.agentId]}
          </p>
        </div>
      </div>
    </button>
  );
}

interface LivingWorkforceSectionProps {
  isStandalonePage?: boolean;
}

export default function LivingWorkforceSection({
  isStandalonePage = false,
}: LivingWorkforceSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const orchestratorMotifRef = useRef<HTMLDivElement | null>(null);
  const [revealedCount, setRevealedCount] = useState(isStandalonePage ? 7 : 0);

  const {
    agentStates,
    activeConnections,
    hoveredAgent,
    setHoveredAgent,
    companyObjective,
    submitCompanyObjective,
  } = useCompany();
  const { openAgentWorkspace, transitioningAgentId } = useWorkspaceTransition();

  const orchestrator = AGENTS_BY_ID.orchestrator;
  const orchLive = agentStates.orchestrator;
  const orchBadge = getStatusBadge(orchLive.status);

  const leftAgents = LEFT_SPECIALIST_IDS.map((id) => AGENTS_BY_ID[id]);
  const rightAgents = RIGHT_SPECIALIST_IDS.map((id) => AGENTS_BY_ID[id]);

  useLayoutEffect(() => {
    if (isStandalonePage) {
      setRevealedCount(7);
      return;
    }

    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    // Desktop: Pinned bidirectional scroll choreography revealing all 7 boxes one by one
    mm.add(
      '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      () => {
        const cardSelectors = [
          '.wf-card-0',
          '.wf-card-1',
          '.wf-card-2',
          '.wf-card-3',
          '.wf-card-4',
          '.wf-card-5',
          '.wf-card-6',
        ];
        const synapseSelectors = [
          '.wf-synapse-1',
          '.wf-synapse-2',
          '.wf-synapse-3',
          '.wf-synapse-4',
          '.wf-synapse-5',
          '.wf-synapse-6',
        ];

        gsap.set(cardSelectors, { autoAlpha: 0 });
        gsap.set(synapseSelectors, { autoAlpha: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: '+=1750',
            pin: true,
            pinSpacing: true,
            scrub: 0.75,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const p = self.progress;
              const count =
                p < 0.05
                  ? 0
                  : Math.min(7, Math.ceil(((p - 0.05) / 0.88) * 7));
              setRevealedCount(count);
            },
          },
        });

        tl.fromTo(
          '.wf-header',
          { autoAlpha: 0.45, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' },
          0
        );

        // 01 · AI CEO / Orchestrator enters first at center
        tl.fromTo(
          '.wf-card-0',
          { autoAlpha: 0, y: 48, scale: 0.92 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' },
          0.12
        );

        // Left specialists 02, 03, 04 enter one by one with their synaptic pathways
        const leftTimings = [1.05, 1.95, 2.85];
        leftTimings.forEach((pos, idx) => {
          const n = idx + 1;
          tl.fromTo(
            `.wf-card-${n}`,
            { autoAlpha: 0, x: -42, y: 20, scale: 0.95 },
            {
              autoAlpha: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.85,
              ease: 'power3.out',
            },
            pos
          ).fromTo(
            `.wf-synapse-${n}`,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.65, ease: 'power2.out' },
            pos + 0.12
          );
        });

        // Right specialists 05, 06, 07 enter one by one with their synaptic pathways
        const rightTimings = [3.75, 4.65, 5.55];
        rightTimings.forEach((pos, idx) => {
          const n = idx + 4;
          tl.fromTo(
            `.wf-card-${n}`,
            { autoAlpha: 0, x: 42, y: 20, scale: 0.95 },
            {
              autoAlpha: 1,
              x: 0,
              y: 0,
              scale: 1,
              duration: 0.85,
              ease: 'power3.out',
            },
            pos
          ).fromTo(
            `.wf-synapse-${n}`,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.65, ease: 'power2.out' },
            pos + 0.12
          );
        });

        // Brief hold at end of pin so all 7 nodes breathe before scrolling past
        tl.to({}, { duration: 0.35 }, 6.4);
      },
      sectionRef
    );

    // Tablet & Mobile: Non-pinned sequential ScrollTrigger reveals on each card
    mm.add(
      '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
      () => {
        setRevealedCount(7);
        for (let i = 0; i <= 6; i++) {
          const el = section.querySelector(`.wf-card-${i}`);
          if (!el) continue;
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 32, scale: 0.96 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.65,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                toggleActions: 'play none none reverse',
              },
            }
          );
        }
      },
      sectionRef
    );

    // Reduced Motion: Keep everything statically visible immediately
    mm.add('(prefers-reduced-motion: reduce)', () => {
      setRevealedCount(7);
    });

    return () => {
      mm.revert();
    };
  }, [isStandalonePage]);

  return (
    <section
      id="workforce"
      ref={sectionRef}
      aria-labelledby="living-workforce-heading"
      className={`relative max-w-[1400px] w-full mx-auto px-6 sm:px-10 md:px-14 ${
        isStandalonePage
          ? 'pt-8 pb-24'
          : 'min-h-screen flex flex-col justify-center py-6 lg:pt-20 lg:pb-8'
      }`}
    >
        {/* Subtle Spatial Dot Field Backdrop */}
        <div
          className="pointer-events-none absolute inset-x-0 top-8 bottom-8 spatial-dot-field opacity-60"
          aria-hidden="true"
        />

        {/* Editorial Section Header */}
        <div className="wf-header relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7 lg:mb-9">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-2.5">
              <span className="w-6 h-[1.5px] bg-amber-glow" />
              <span className="font-mono text-[12px] font-medium tracking-[0.18em] uppercase text-amber-bright">
                The Living Workforce · 07 Specialists
              </span>
            </div>

            {isStandalonePage ? (
              <h1
                id="living-workforce-heading"
                className="hero-headline text-chalk-50"
              >
                <span className="hero-headline-primary">Seven minds.</span>
                <br />
                <span className="orchestrated-highlight font-semibold">
                  Orchestrated
                  <span className="orchestrated-underline" aria-hidden="true" />
                </span>{' '}
                <span className="text-chalk-200 font-normal">as one.</span>
              </h1>
            ) : (
              <h2
                id="living-workforce-heading"
                className="section-headline text-chalk-50"
              >
                <span className="hero-headline-primary">Seven minds.</span>
                <br />
                <span className="orchestrated-highlight font-semibold">
                  Orchestrated
                  <span className="orchestrated-underline" aria-hidden="true" />
                </span>{' '}
                <span className="text-chalk-200 font-normal">as one.</span>
              </h2>
            )}
          </div>

          <div className="max-w-lg space-y-3.5">
            <p className="font-body text-[15.5px] md:text-[17px] text-chalk-200/90 font-normal leading-[1.55]">
              One executive core directing six autonomous departments — from
              market intelligence to shipped code and financial discipline.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  submitCompanyObjective(
                    'Synchronize market research, product build, launch copy, and seed budget across all departments.'
                  )
                }
                className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full text-[11.5px] font-mono font-medium uppercase tracking-wider bg-amber-glow/15 hover:bg-amber-glow/25 border border-amber-glow/45 text-amber-bright transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulate Live Delegation</span>
              </button>

              {!isStandalonePage && (
                <span className="hidden lg:inline-flex items-center px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] font-mono text-[11px] uppercase tracking-wider text-chalk-300">
                  {revealedCount} / 7 Revealed
                </span>
              )}
            </div>
          </div>
        </div>

        {/* SPATIAL CONSTELLATION STAGE */}
        <div className="relative z-10">
          {/* Desktop Synaptic SVG Signal Layer Connecting Center Orchestrator to All 6 Specialists */}
          <svg
            viewBox="0 0 1000 640"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="synapseLeftGrad"
                x1="50%"
                y1="50%"
                x2="0%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#F29C50" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.35" />
              </linearGradient>
              <linearGradient
                id="synapseRightGrad"
                x1="50%"
                y1="50%"
                x2="100%"
                y2="50%"
              >
                <stop offset="0%" stopColor="#F29C50" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#E2E8F0" stopOpacity="0.35" />
              </linearGradient>
            </defs>

            {(
              Object.entries(SYNAPSE_PATHS) as Array<
                [
                  Exclude<AgentId, 'orchestrator'>,
                  { d: string; endX: number; endY: number }
                ]
              >
            ).map(([specId, coords]) => {
              const specState = agentStates[specId];
              const isSignalLit =
                hoveredAgent === specId ||
                hoveredAgent === 'orchestrator' ||
                activeConnections.includes(specId) ||
                specState.status === 'working' ||
                specState.status === 'assigned';

              const gradId = LEFT_SPECIALIST_IDS.includes(specId)
                ? 'url(#synapseLeftGrad)'
                : 'url(#synapseRightGrad)';

              return (
                <g key={specId} className={`wf-synapse-${SYNAPSE_ORDER[specId]}`}>
                  {/* Base fine architectural filament */}
                  <path
                    d={coords.d}
                    fill="none"
                    stroke={
                      isSignalLit
                        ? 'rgba(224, 125, 56, 0.38)'
                        : 'rgba(255, 255, 255, 0.09)'
                    }
                    strokeWidth={isSignalLit ? '1.35' : '1'}
                  />

                  {/* Illuminated traveling delegation signal */}
                  {isSignalLit && (
                    <path
                      d={coords.d}
                      fill="none"
                      stroke={gradId}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      className="synapse-signal-active"
                    />
                  )}

                  {/* Terminal synaptic anchor dot */}
                  <circle
                    cx={coords.endX}
                    cy={coords.endY}
                    r={isSignalLit ? '3.4' : '2.2'}
                    fill={isSignalLit ? '#F29C50' : 'rgba(255,255,255,0.22)'}
                  />
                </g>
              );
            })}
          </svg>

          {/* 3-Column Spatial Workforce Layout */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
            {/* LEFT WING: 02 Researcher (.wf-card-1), 03 Engineer (.wf-card-2), 04 Marketing (.wf-card-3) */}
            <div className="order-2 lg:order-1 lg:col-span-4 flex flex-col justify-between space-y-3.5 lg:space-y-4">
              {leftAgents.map((agent, idx) => (
                <div key={agent.agentId} className={`wf-card-${idx + 1}`}>
                  <SpecialistNode agent={agent} />
                </div>
              ))}
            </div>

            {/* CENTER NEXUS: 01 AI CEO / Orchestrator (.wf-card-0) */}
            <div className="order-1 lg:order-2 lg:col-span-4 flex items-center justify-center py-1 lg:py-2">
              <div className="wf-card-0 w-full max-w-[390px]">
                <button
                  type="button"
                  onMouseEnter={() => setHoveredAgent('orchestrator')}
                  onMouseLeave={() => setHoveredAgent(null)}
                  onFocus={() => setHoveredAgent('orchestrator')}
                  onBlur={() => setHoveredAgent(null)}
                  onClick={() =>
                    openAgentWorkspace(
                      'orchestrator',
                      orchestratorMotifRef.current
                    )
                  }
                  aria-label={`Open ${orchestrator.name} executive workspace`}
                  className={`group relative w-full max-w-[390px] text-center px-6 py-6 sm:py-7 rounded-[28px] transition-all duration-300 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-glow/80 bg-gradient-to-b from-[#141218]/95 via-[#0d0d12]/95 to-[#09090d]/95 border ${
                    hoveredAgent === 'orchestrator'
                      ? 'border-amber-glow/65 -translate-y-1.5 shadow-[0_28px_80px_-20px_rgba(224,125,56,0.38)]'
                      : 'border-amber-glow/30 shadow-[0_24px_70px_-24px_rgba(224,125,56,0.22)]'
                  } ${
                    transitioningAgentId !== null &&
                    transitioningAgentId !== 'orchestrator'
                      ? 'opacity-45'
                      : 'opacity-100'
                  }`}
                >
                  {/* Soft warm central intelligence halo */}
                  <div
                    className="pointer-events-none absolute -inset-px rounded-[28px] bg-gradient-to-b from-amber-glow/[0.09] via-transparent to-transparent opacity-80"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex flex-col items-center space-y-3.5">
                    <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-amber-glow/[0.12] border border-amber-glow/35">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-glow animate-pulse" />
                      <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-amber-bright">
                        {orchestrator.index} · Central Executive Node
                      </span>
                    </div>

                    {/* Prominent Central Intelligence Motif */}
                    <div
                      ref={orchestratorMotifRef}
                      className="py-0.5 transition-transform duration-500 group-hover:scale-105"
                    >
                      <AgentMotif
                        agentId="orchestrator"
                        size={122}
                        active={
                          hoveredAgent === 'orchestrator' ||
                          activeConnections.length > 0
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-display text-[24px] sm:text-[26px] font-semibold text-white tracking-[-0.025em]">
                        {orchestrator.name}
                      </h3>
                      <p className="font-body text-[13.5px] sm:text-[14px] text-chalk-200/85 font-normal max-w-[34ch] mx-auto leading-[1.52] [text-wrap:balance]">
                        {CARD_SUMMARIES.orchestrator}
                      </p>
                    </div>

                    {/* Active Company Directive Readout */}
                    <div className="w-full pt-3 border-t border-white/[0.09] text-left space-y-1">
                      <div className="flex items-center justify-between font-mono text-[10.5px] font-medium uppercase tracking-wider">
                        <span className="text-chalk-400">
                          Active Company Directive
                        </span>
                        <span className={orchBadge.textClass}>
                          {orchBadge.label}
                        </span>
                      </div>
                      <p className="font-body text-[13px] text-chalk-100 font-normal line-clamp-2 leading-snug">
                        “{companyObjective}”
                      </p>
                    </div>

                    <div className="pt-1 inline-flex items-center space-x-2 font-display text-[12.5px] font-semibold tracking-[0.04em] uppercase text-amber-bright group-hover:text-white transition-colors">
                      <span>Enter Executive Workspace</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* RIGHT WING: 05 Finance (.wf-card-4), 06 HR (.wf-card-5), 07 Operations (.wf-card-6) */}
            <div className="order-3 lg:col-span-4 flex flex-col justify-between space-y-3.5 lg:space-y-4">
              {rightAgents.map((agent, idx) => (
                <div key={agent.agentId} className={`wf-card-${idx + 4}`}>
                  <SpecialistNode agent={agent} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Scroll Cue (Desktop Pinned Sequence) */}
        {!isStandalonePage && (
          <div
            className={`hidden lg:flex items-center justify-center pt-5 transition-opacity duration-300 ${
              revealedCount >= 7 ? 'opacity-0' : 'opacity-100'
            }`}
            aria-hidden="true"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-chalk-400">
              Scroll to reveal all 7 minds ↓ · {revealedCount} / 7
            </span>
          </div>
        )}
      </section>
  );
}
