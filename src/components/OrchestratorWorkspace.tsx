import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  FileText,
  ShieldCheck,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  AGENTS_BY_ID,
  SPECIALIST_AGENTS,
  type AgentId,
  type ApprovalItem,
  type DeliverableArtifact,
} from '../data/agents';
import { useCompany } from '../context/CompanyContext';
import DimensionalAgentIcon from './DimensionalAgentIcon';
import OrchestratorCenterpiece3D, {
  getReferenceStatusDisplay,
} from './OrchestratorCenterpiece3D';
import { useWorkspaceTransition } from './WorkspaceTransition';

gsap.registerPlugin(ScrollTrigger);

const QUICK_COMPANY_OBJECTIVES = [
  'Launch an AI-powered education startup.',
  'Validate SaaS pricing, ship onboarding, and model 18m runway.',
  'Prepare Q2 beta launch across research, code, marketing, and ops.',
];

const ORCHESTRATION_STAGES = [
  {
    stage: 1,
    title: '01 · Goal Breakdown',
    description:
      'Translates your company objective into concrete milestones, deliverables, and risk checkpoints.',
  },
  {
    stage: 2,
    title: '02 · Parallel Delegation',
    description:
      'Routes clear assignments to Research, Engineering, Marketing, Finance, HR, and Operations simultaneously.',
  },
  {
    stage: 3,
    title: '03 · Deliverable Synthesis',
    description:
      'Collects finished specs, models, code plans, and runbooks while keeping every department synchronized.',
  },
  {
    stage: 4,
    title: '04 · Founder Sign-Off',
    description:
      'Surfaces high-impact launch gates and consolidated company reports for your final approval.',
  },
] as const;

function getStageLabel(current: number): string {
  switch (current) {
    case 1:
      return 'Breaking Down Goal';
    case 2:
      return 'Delegating to Specialists';
    case 3:
      return 'Synthesizing Deliverables';
    default:
      return 'Ready for Founder Review';
  }
}

/**
 * Accessible native <dialog> wrapper following modern HTML top-layer best practices:
 * - Opened via showModal() with closedby="any"
 * - Pointer-coordinate light-dismiss fallback where HTMLDialogElement.prototype.closedBy is absent
 * - Resets dialog.returnValue on close
 */
function NativeModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native dialog closedBy support (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      const onDown = (e: PointerEvent) => {
        pressedOutside = e.target === dialog && isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && e.target === dialog && isOutside(e)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="m-auto w-[min(92vw,580px)] rounded-2xl p-0 bg-[#0d0d13] text-chalk-100 border border-white/[0.12] shadow-[0_32px_90px_rgba(0,0,0,0.95)]"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="space-y-1">
            {subtitle && (
              <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-amber-bright">
                {subtitle}
              </div>
            )}
            <h1
              id={titleId}
              className="font-display text-xl sm:text-2xl font-normal text-chalk-50 tracking-tight"
            >
              {title}
            </h1>
          </div>

          <form method="dialog">
            <button
              type="submit"
              value="cancel"
              autoFocus
              aria-label="Close dialog"
              className="w-8 h-8 rounded-full flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-chalk-300 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>

        {children}
      </div>
    </dialog>
  );
}

function downloadDeliverableMarkdown(doc: DeliverableArtifact) {
  const lines = [
    `# ${doc.title}`,
    ``,
    `- **Author**: ${doc.agentName ?? 'NovaMind Specialist'}`,
    `- **Type**: ${doc.outputType ?? doc.format}`,
    `- **Timestamp**: ${doc.updatedAt}`,
    ``,
    `## Overview`,
    doc.summary,
    ``,
    ...doc.sections.flatMap((sec) => [`## ${sec.heading}`, sec.body, ``]),
  ];
  const blob = new Blob([lines.join('\n')], {
    type: 'text/markdown;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = doc.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `novamind-${slug || 'deliverable'}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function scrollToSection(sectionId: string) {
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function formatUpdatedLabel(updatedAt: string) {
  return updatedAt.toLowerCase().startsWith('updated')
    ? updatedAt
    : `Updated ${updatedAt}`;
}

export default function OrchestratorWorkspace() {
  const rootRef = useRef<HTMLElement | null>(null);
  const {
    backendEngine,
    agentStates,
    companyObjective,
    objectiveStage,
    orchestratorFeed,
    recentDeliverables,
    pendingApprovals,
    submitCompanyObjective,
    resolveApproval,
  } = useCompany();
  const { openAgentWorkspace } = useWorkspaceTransition();

  const [objectiveInput, setObjectiveInput] = useState(companyObjective);
  const [reviewingApproval, setReviewingApproval] =
    useState<ApprovalItem | null>(null);
  const [previewingDeliverable, setPreviewingDeliverable] =
    useState<DeliverableArtifact | null>(null);

  useEffect(() => {
    setObjectiveInput(companyObjective);
  }, [companyObjective]);

  // Hero entrance + bidirectional scroll reveal respecting reduced-motion preferences
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const heroTargets = root.querySelectorAll('.ceo-hero-reveal');
      if (heroTargets.length) {
        gsap.fromTo(
          heroTargets,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      const scrollSections = root.querySelectorAll<HTMLElement>(
        '.ceo-scroll-section'
      );
      scrollSections.forEach((sec) => {
        gsap.fromTo(
          sec,
          { autoAlpha: 0, y: 26 },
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
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(root.querySelectorAll('.ceo-hero-reveal, .ceo-scroll-section'), {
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

  const handleObjectiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = objectiveInput.trim();
    if (!trimmed) return;
    submitCompanyObjective(trimmed);
  };

  const unresolvedCount = pendingApprovals.filter(
    (a) => a.decision === 'pending'
  ).length;
  const isStageComplete = objectiveStage.percent === 100;

  return (
    <main
      ref={rootRef}
      className="relative z-10 flex-1 w-full max-w-[1400px] mx-auto px-5 sm:px-8 lg:px-12 pt-2 pb-20"
    >
      {/* Subtle Sweeping Warm-Amber Orbital Horizon Arc */}
      <svg
        viewBox="0 0 1440 360"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -top-8 left-0 right-0 w-full h-[290px] z-0 opacity-85"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ceoHorizonArc" x1="0%" y1="65%" x2="72%" y2="0%">
            <stop offset="0%" stopColor="#E07D38" stopOpacity="0.38" />
            <stop offset="38%" stopColor="#F29C50" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -80 280 Q 430 -35 1220 42"
          stroke="url(#ceoHorizonArc)"
          strokeWidth="1.4"
        />
      </svg>

      {/* =====================================================================
          SECTION 1: CALM EXECUTIVE HERO & 3D COMMAND CORE
         ===================================================================== */}
      <section
        aria-label="AI CEO Orchestrator Command Stage"
        className="relative z-10 min-h-[calc(100vh-108px)] py-2 lg:py-4 flex flex-col justify-between gap-4"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-center my-auto">
          {/* LEFT: HIGH-CONTRAST EDITORIAL TYPOGRAPHY & OBJECTIVE DESK */}
          <div className="ceo-hero-reveal lg:col-span-5 flex flex-col space-y-5 min-w-0">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-amber-bright">
                  <span className="w-5 h-[1.5px] bg-amber-bright" />
                  <span>AI CEO Workspace</span>
                </div>
                <span
                  className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-[10.5px] font-mono font-semibold uppercase tracking-wider border shadow-[0_0_16px_rgba(242,156,80,0.16)] ${
                    backendEngine === 'gemini-live'
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      : 'bg-amber-glow/15 border border-amber-glow/40 text-amber-bright'
                  }`}
                  title={
                    backendEngine === 'gemini-live'
                      ? 'Connected to live Gemini 4 Hydrogen API + SQLite WAL persistence'
                      : 'Connected to NovaMind Backend + SQLite WAL persistence'
                  }
                >
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {backendEngine === 'gemini-live'
                      ? 'Gemini 4 Live · SQLite'
                      : 'Backend Active · SQLite'}
                  </span>
                </span>
              </div>

              <h1 className="font-display text-[44px] sm:text-[56px] xl:text-[62px] font-bold leading-[1.03] tracking-[-0.038em]">
                <span className="hero-headline-primary block">AI CEO /</span>
                <span className="hero-headline-amber block">Orchestrator</span>
              </h1>

              <p className="font-body text-[16px] sm:text-[17px] text-chalk-200 font-normal leading-[1.68] max-w-[46ch]">
                Your startup’s{' '}
                <span className="text-white font-semibold">
                  central command desk
                </span>
                . Give one high-level goal below—your AI CEO breaks it down,
                delegates to your{' '}
                <span className="text-amber-bright font-medium">
                  6 specialist departments
                </span>
                , tracks every milestone, and brings{' '}
                <span className="text-white font-semibold">
                  finished deliverables
                </span>{' '}
                here for your sign-off.
              </p>
            </div>

            {/* Highlighted Current Company Objective Card */}
            <div className="ceo-objective-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center space-x-2">
                  <Target className="w-4 h-4 text-amber-bright shrink-0" />
                  <span className="font-display text-[16px] font-semibold text-white">
                    Current Company Objective
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-glow/12 border border-amber-glow/30 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-bright">
                  Editable
                </span>
              </div>

              <form
                onSubmit={handleObjectiveSubmit}
                className="flex items-end justify-between gap-3"
              >
                <label htmlFor="ceo-objective-input" className="sr-only">
                  Enter a company-wide objective
                </label>
                <textarea
                  id="ceo-objective-input"
                  rows={2}
                  value={objectiveInput}
                  onChange={(e) => setObjectiveInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (objectiveInput.trim()) {
                        submitCompanyObjective(objectiveInput.trim());
                      }
                    }
                  }}
                  placeholder="Launch an AI-powered education startup."
                  className="flex-1 min-w-0 resize-none bg-transparent font-display text-[17.5px] sm:text-[19px] font-medium text-white placeholder:text-chalk-500 leading-snug focus:outline-none border-b border-white/[0.1] focus:border-amber-glow/65 pb-1.5 transition-colors"
                />

                <button
                  type="submit"
                  disabled={!objectiveInput.trim()}
                  aria-label="Delegate company objective to AI workforce"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full shrink-0 bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-semibold text-[13px] tracking-[-0.01em] shadow-[0_8px_28px_rgba(242,156,80,0.42)] transition-all duration-200 disabled:opacity-40 cursor-pointer"
                >
                  <span>Delegate</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.4]" />
                </button>
              </form>

              {/* Named Stage & Animated Progress Bar */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-body text-[13px] font-medium text-white">
                    <span
                      className={`w-2 h-2 rounded-full ${isStageComplete
                        ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                        : 'bg-amber-bright animate-pulse shadow-[0_0_8px_#F29C50]'
                        }`}
                    />
                    <span>{getStageLabel(objectiveStage.current)}</span>
                  </span>
                  <span className="font-display text-[13px] font-semibold text-amber-bright shrink-0">
                    Stage {objectiveStage.current} of {objectiveStage.total} ·{' '}
                    {objectiveStage.percent}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#d8722c] via-[#f29c50] to-[#ffd19c] shadow-[0_0_12px_rgba(242,156,80,0.65)] transition-all duration-500"
                    style={{ width: `${objectiveStage.percent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Try an Example Goal */}
            <div className="space-y-2">
              <div className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-chalk-300">
                Try an example goal:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {QUICK_COMPANY_OBJECTIVES.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setObjectiveInput(preset);
                      submitCompanyObjective(preset);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-medium font-body text-chalk-100 hover:text-white bg-white/[0.045] hover:bg-amber-glow/18 border border-white/[0.12] hover:border-amber-glow/50 transition-all cursor-pointer"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-glow/80" />
                    <span>
                      {idx === 0
                        ? 'AI Education Startup'
                        : idx === 1
                          ? 'SaaS + 18m Runway'
                          : 'Q2 Beta Launch'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Clean 2x2 Architectural Section Jump Cards */}
            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => scrollToSection('ceo-activity')}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.035] hover:bg-white/[0.075] border border-white/[0.1] hover:border-amber-glow/45 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-amber-bright">
                    01
                  </span>
                  <span className="font-display text-[13px] font-semibold text-chalk-100 truncate">
                    Execution Log
                  </span>
                </span>
                <ArrowDown className="w-3.5 h-3.5 text-chalk-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('ceo-team')}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.035] hover:bg-white/[0.075] border border-white/[0.1] hover:border-amber-glow/45 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-amber-bright">
                    02
                  </span>
                  <span className="font-display text-[13px] font-semibold text-chalk-100 truncate">
                    6 Specialists
                  </span>
                </span>
                <ArrowDown className="w-3.5 h-3.5 text-chalk-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('ceo-approvals')}
                className="px-3.5 py-2.5 rounded-xl bg-amber-glow/12 hover:bg-amber-glow/20 border border-amber-glow/40 flex items-center justify-between gap-2 text-left shadow-[0_0_20px_rgba(224,125,56,0.14)] transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-amber-bright">
                    03
                  </span>
                  <span className="font-display text-[13px] font-semibold text-white truncate">
                    Approvals
                  </span>
                </span>
                <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-amber-bright text-graphite-950 font-mono text-[11px] font-bold shrink-0">
                  {unresolvedCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('ceo-deliverables')}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.035] hover:bg-white/[0.075] border border-white/[0.1] hover:border-amber-glow/45 flex items-center justify-between gap-2 text-left transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-amber-bright">
                    04
                  </span>
                  <span className="font-display text-[13px] font-semibold text-chalk-100 truncate">
                    Deliverables
                  </span>
                </span>
                <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-white/[0.1] text-white font-mono text-[11px] font-semibold shrink-0">
                  {recentDeliverables.length}
                </span>
              </button>
            </div>
          </div>

          {/* RIGHT: SPACIOUS 3D PARTICLE INTELLIGENCE SPHERE & 6 ORBITAL SPECIALISTS */}
          <div className="ceo-hero-reveal lg:col-span-7 flex flex-col items-center justify-center min-w-0">
            <OrchestratorCenterpiece3D />
            <div className="mt-2 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.035] border border-white/[0.09] font-body text-[12.5px] text-chalk-200 text-center">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-bright shrink-0 shadow-[0_0_8px_#F29C50]" />
              <span>
                Interactive Core — click any specialist orb to open their
                workspace
              </span>
            </div>
          </div>
        </div>

        {/* Highlighted Bottom Scroll Cue */}
        <div className="ceo-hero-reveal flex justify-center pt-1">
          <button
            type="button"
            onClick={() => scrollToSection('ceo-activity')}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white/[0.045] hover:bg-amber-glow/15 border border-white/[0.12] hover:border-amber-glow/45 font-display text-[12.5px] font-medium text-chalk-100 hover:text-white transition-all cursor-pointer"
          >
            <span>
              Scroll to inspect execution log, team, approvals &amp;
              deliverables
            </span>
            <ArrowDown className="w-4 h-4 text-amber-bright" />
          </button>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: LIVE EXECUTION & ORCHESTRATION PROGRESS
         ===================================================================== */}
      <section
        id="ceo-activity"
        aria-labelledby="ceo-activity-heading"
        className="ceo-scroll-section mt-16 pt-16 md:pt-20 hairline-border-t scroll-mt-24"
      >
        <div className="mb-10 max-w-3xl space-y-3.5">
          <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-amber-bright">
            <span className="w-5 h-[1.5px] bg-amber-bright" />
            <span>
              01 · Execution Log ·{' '}
              {orchestratorFeed[0]?.isDemoBaseline
                ? 'Demo Baseline'
                : 'Live Demo Run'}
            </span>
          </div>
          <h2
            id="ceo-activity-heading"
            className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-semibold leading-[1.1] tracking-[-0.032em] text-white"
          >
            How your objective is{' '}
            <span className="hero-headline-amber">being executed</span>
          </h2>
          <p className="font-body text-[16px] sm:text-[16.5px] text-chalk-200 leading-[1.68]">
            Whenever you set or update an objective above, the AI CEO translates
            it into coordinated department tasks. Track which stage is active
            and read the complete timeline of handoffs below.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left: 4-Stage Orchestration Explainer */}
          <div className="lg:col-span-4 ceo-glass-panel rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-bright" />
                <h3 className="font-display text-[17px] font-semibold text-white">
                  Orchestration Stages
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-glow/12 border border-amber-glow/30 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-bright">
                Stage {objectiveStage.current}/4
              </span>
            </div>

            <ol className="space-y-4">
              {ORCHESTRATION_STAGES.map((st) => {
                const isCompleted =
                  st.stage < objectiveStage.current ||
                  (st.stage === objectiveStage.current &&
                    objectiveStage.percent === 100);
                const isCurrent =
                  st.stage === objectiveStage.current &&
                  objectiveStage.percent < 100;

                return (
                  <li
                    key={st.stage}
                    className={`rounded-xl p-4 border transition-colors ${isCurrent
                      ? 'bg-amber-glow/12 border-amber-glow/40'
                      : isCompleted
                        ? 'bg-emerald-500/[0.06] border-emerald-400/25'
                        : 'bg-white/[0.025] border-white/[0.07]'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-display text-[15.5px] font-semibold text-white">
                        {st.title}
                      </span>
                      {isCompleted ? (
                        <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400 flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 text-emerald-300 stroke-[2.6]" />
                        </span>
                      ) : isCurrent ? (
                        <span className="w-5 h-5 rounded-full bg-amber-glow/20 border border-amber-bright flex items-center justify-center shrink-0">
                          <span className="w-2 h-2 rounded-full bg-amber-bright animate-pulse" />
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-white/[0.04] border border-white/20 shrink-0" />
                      )}
                    </div>
                    <p className="font-body text-[14px] text-chalk-200/90 leading-relaxed">
                      {st.description}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Right: Complete Un-truncated Activity Timeline */}
          <div className="lg:col-span-8 ceo-glass-panel rounded-2xl p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div className="flex items-center space-x-2.5">
                <Zap className="w-4 h-4 text-amber-bright fill-amber-bright/25" />
                <h3 className="font-display text-[18px] font-semibold text-white">
                  Live Activity Feed
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] font-mono text-[11px] font-medium uppercase tracking-wider text-chalk-200">
                Showing {Math.min(orchestratorFeed.length, 8)} events
              </span>
            </div>

            <ol className="relative space-y-5 pl-1">
              <div
                className="pointer-events-none absolute left-[13px] top-3 bottom-3 w-[1px] bg-gradient-to-b from-emerald-400/45 via-amber-glow/35 to-white/[0.08]"
                aria-hidden="true"
              />

              {orchestratorFeed.slice(0, 8).map((item) => {
                const isDone = item.status === 'done';
                const isActive = item.status === 'active';
                const isError = item.status === 'error';

                const statusText = isDone
                  ? 'Completed'
                  : isActive
                    ? 'In Progress'
                    : isError
                      ? 'Attention'
                      : 'Queued';

                return (
                  <li
                    key={item.id}
                    className="relative flex items-start gap-4 pl-0.5"
                  >
                    <div className="relative z-10 mt-1 shrink-0">
                      {isDone ? (
                        <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400 flex items-center justify-center shadow-[0_0_10px_rgba(52,211,153,0.4)]">
                          <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                        </span>
                      ) : isActive ? (
                        <span className="w-5 h-5 rounded-full bg-amber-glow/20 border border-amber-bright flex items-center justify-center shadow-[0_0_12px_rgba(242,156,80,0.65)]">
                          <span className="w-2 h-2 rounded-full bg-amber-bright animate-pulse" />
                        </span>
                      ) : isError ? (
                        <span className="w-5 h-5 rounded-full bg-rose-500/20 border border-rose-400 flex items-center justify-center">
                          <X className="w-3 h-3 text-rose-300" />
                        </span>
                      ) : (
                        <span className="w-5 h-5 rounded-full bg-[#111117] border border-white/20 block" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 rounded-xl bg-white/[0.025] border border-white/[0.07] p-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-display text-[16px] font-semibold text-white">
                            {item.title}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-mono text-[10.5px] font-semibold uppercase tracking-wider border ${isDone
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              : isActive
                                ? 'bg-amber-glow/18 text-amber-bright border-amber-glow/40'
                                : isError
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                                  : 'bg-white/[0.05] text-chalk-200 border-white/[0.1]'
                              }`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <span className="font-mono text-[11.5px] text-chalk-300 shrink-0">
                          {item.timestamp}
                        </span>
                      </div>

                      <p className="font-body text-[14.5px] text-chalk-200/90 leading-relaxed">
                        {item.subtitle}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: YOUR CONNECTED AI WORKFORCE (6 SPECIALIST WORKSPACES)
         ===================================================================== */}
      <section
        id="ceo-team"
        aria-labelledby="ceo-team-heading"
        className="ceo-scroll-section mt-20 pt-16 md:pt-20 hairline-border-t scroll-mt-24"
      >
        <div className="mb-10 max-w-3xl space-y-3.5">
          <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-amber-bright">
            <span className="w-5 h-[1.5px] bg-amber-bright" />
            <span>02 · Connected Specialists · 06 Departments</span>
          </div>
          <h2
            id="ceo-team-heading"
            className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-semibold leading-[1.1] tracking-[-0.032em] text-white"
          >
            Your specialist team{' '}
            <span className="hero-headline-amber">
              reporting to the AI CEO
            </span>
          </h2>
          <p className="font-body text-[16px] sm:text-[16.5px] text-chalk-200 leading-[1.68]">
            Each AI department runs its own dedicated workspace with specialized
            tools, live tasks, and deliverables. Select any specialist below to
            inspect their work or assign a direct task.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pb-2">
          {SPECIALIST_AGENTS.map((spec) => {
            const specId = spec.agentId as Exclude<AgentId, 'orchestrator'>;
            const st = agentStates[spec.agentId];
            const meta = getReferenceStatusDisplay(st.status);

            return (
              <button
                key={spec.agentId}
                type="button"
                onClick={(ev) =>
                  openAgentWorkspace(spec.agentId, ev.currentTarget)
                }
                aria-label={`Open ${spec.name} workspace (${meta.label})`}
                className="how-cube-box group p-6 sm:p-7 flex flex-col justify-between min-h-[255px] text-left cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-[#0b0c11]/90 border border-white/[0.12] flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                      <DimensionalAgentIcon
                        kind={specId}
                        size={42}
                        className="transition-transform duration-200 group-hover:scale-110"
                      />
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.11] font-mono text-[10.5px] font-semibold uppercase tracking-wider ${meta.colorClass}`}
                    >
                      {meta.isCheck ? (
                        <Check className="w-3 h-3 stroke-[2.8]" />
                      ) : (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                        />
                      )}
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-bright/85 mb-1.5">
                    {spec.department}
                  </div>
                  <h3 className="font-display text-[21px] font-semibold text-white tracking-[-0.02em] mb-2.5">
                    {spec.name}
                  </h3>
                  <p className="font-body text-[14.5px] text-chalk-200/90 leading-[1.62]">
                    {st.currentTask || spec.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2 font-mono text-[11.5px] font-semibold uppercase tracking-[0.11em]">
                  <span className="text-chalk-300">Department Workspace</span>
                  <span className="inline-flex items-center gap-1 text-amber-bright group-hover:text-white transition-colors">
                    <span>Open Workspace</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: DECISIONS WAITING FOR YOUR SIGN-OFF
         ===================================================================== */}
      <section
        id="ceo-approvals"
        aria-labelledby="ceo-approvals-heading"
        className="ceo-scroll-section mt-20 pt-16 md:pt-20 hairline-border-t scroll-mt-24"
      >
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-3xl space-y-3.5">
            <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-amber-bright">
              <span className="w-5 h-[1.5px] bg-amber-bright" />
              <span>03 · Founder Governance</span>
            </div>
            <h2
              id="ceo-approvals-heading"
              className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-semibold leading-[1.1] tracking-[-0.032em] text-white"
            >
              Decisions waiting for{' '}
              <span className="hero-headline-amber">your sign-off</span>
            </h2>
            <p className="font-body text-[16px] sm:text-[16.5px] text-chalk-200 leading-[1.68]">
              Your AI team prepares launches, budgets, and policies
              autonomously—but high-impact actions always pause here for human
              approval. Inspect the impact scope before approving or rejecting.
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border font-mono text-[11.5px] font-semibold uppercase tracking-wider shrink-0 self-start sm:self-end ${unresolvedCount > 0
              ? 'bg-amber-glow/15 border-amber-glow/45 text-amber-bright shadow-[0_0_20px_rgba(242,156,80,0.2)]'
              : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
              }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {unresolvedCount > 0
                ? `${unresolvedCount} Pending Decision${unresolvedCount === 1 ? '' : 's'
                }`
                : 'All Clear'}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          {pendingApprovals.map((item) => (
            <article
              key={item.id}
              className="ceo-glass-panel rounded-2xl p-6 sm:p-7 space-y-5"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl shrink-0 bg-gradient-to-br from-amber-glow/20 via-[#16151d] to-[#0b0b10] border border-amber-glow/35 flex items-center justify-center">
                    <DimensionalAgentIcon
                      kind={
                        item.fromAgent === 'orchestrator'
                          ? 'marketing'
                          : item.fromAgent
                      }
                      size={40}
                    />
                  </div>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-[20px] sm:text-[22px] font-semibold text-white">
                        {item.title}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold uppercase tracking-wider ${item.riskLevel === 'Low Risk'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                          : 'bg-amber-glow/18 text-amber-bright border border-amber-glow/35'
                          }`}
                      >
                        {item.riskLevel}
                      </span>
                    </div>
                    <div className="font-mono text-[11.5px] text-chalk-300">
                      Prepared by{' '}
                      <span className="text-white font-medium">
                        {AGENTS_BY_ID[item.fromAgent].name}
                      </span>{' '}
                      · {item.submittedAt}
                    </div>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setReviewingApproval(item)}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-chalk-100 font-display font-semibold text-[13px] transition-colors cursor-pointer"
                  >
                    Review Full Scope
                  </button>

                  {item.decision === 'pending' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => resolveApproval(item.id, 'approved')}
                        className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-semibold text-[13px] shadow-[0_6px_22px_rgba(242,156,80,0.38)] transition-all cursor-pointer"
                      >
                        <span>Approve</span>
                        <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resolveApproval(item.id, 'rejected')}
                        className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.11] hover:border-rose-400/40 text-chalk-200 hover:text-rose-200 font-display font-semibold text-[13px] transition-colors cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  ) : (
                    <span
                      className={`px-3.5 py-2 rounded-xl font-mono text-[11.5px] font-semibold uppercase border ${item.decision === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                        : 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                        }`}
                    >
                      {item.decision === 'approved' ? 'Approved ✓' : 'Rejected'}
                    </span>
                  )}
                </div>
              </div>

              <p className="font-body text-[15.5px] text-chalk-200 leading-relaxed">
                {item.summary}
              </p>

              <div className="rounded-xl bg-white/[0.025] border border-white/[0.08] p-4 sm:p-5 space-y-2.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-bright">
                  What this changes if approved
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {item.scopeDetails.map((detail, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 font-body text-[14px] text-chalk-200/90 leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-bright mt-2 shrink-0" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: COMPLETED DELIVERABLES READY TO INSPECT & DOWNLOAD
         ===================================================================== */}
      <section
        id="ceo-deliverables"
        aria-labelledby="ceo-deliverables-heading"
        className="ceo-scroll-section mt-20 pt-16 md:pt-20 hairline-border-t scroll-mt-24"
      >
        <div className="mb-10 max-w-3xl space-y-3.5">
          <div className="inline-flex items-center gap-2.5 font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-amber-bright">
            <span className="w-5 h-[1.5px] bg-amber-bright" />
            <span>
              04 · Completed Outputs · {recentDeliverables.length} Documents
              Ready
            </span>
          </div>
          <h2
            id="ceo-deliverables-heading"
            className="font-display text-[30px] sm:text-[38px] lg:text-[44px] font-semibold leading-[1.1] tracking-[-0.032em] text-white"
          >
            Deliverables ready to{' '}
            <span className="hero-headline-amber">inspect &amp; download</span>
          </h2>
          <p className="font-body text-[16px] sm:text-[16.5px] text-chalk-200 leading-[1.68]">
            All research briefs, architecture blueprints, marketing campaigns,
            and financial models produced across your departments are collected
            here. Read any report inline or export it as Markdown.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-3">
          {recentDeliverables.map((doc) => (
            <article
              key={doc.id}
              className="how-cube-box p-6 sm:p-7 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl shrink-0 bg-gradient-to-br from-amber-glow/18 via-[#14141c] to-[#0a0a0f] border border-white/[0.12] flex items-center justify-center">
                      <DimensionalAgentIcon kind="deliverableStack" size={38} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-bright">
                        {doc.agentName ?? 'NovaMind Specialist'} ·{' '}
                        {doc.outputType ?? doc.format}
                      </div>
                      <div className="font-mono text-[11px] text-chalk-300 mt-0.5">
                        {doc.metricsTag ?? doc.format} ·{' '}
                        {formatUpdatedLabel(doc.updatedAt)}
                      </div>
                    </div>
                  </div>
                </div>

                <h3 className="font-display text-[20px] sm:text-[21px] font-semibold text-white leading-snug">
                  {doc.title}
                </h3>

                <p className="font-body text-[14.5px] sm:text-[15px] text-chalk-200/90 leading-[1.62]">
                  {doc.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewingDeliverable(doc)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white font-display font-semibold text-[13px] transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-bright" />
                  <span>Preview Full Report</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadDeliverableMarkdown(doc)}
                  aria-label={`Download ${doc.title} as Markdown`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-glow/15 hover:bg-amber-glow text-amber-bright hover:text-graphite-950 border border-amber-glow/45 font-mono font-semibold text-[11.5px] uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .MD</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =====================================================================
          NATIVE <DIALOG> MODALS FOR APPROVAL REVIEW & DELIVERABLE PREVIEW
         ===================================================================== */}
      <NativeModalDialog
        open={Boolean(reviewingApproval)}
        onClose={() => setReviewingApproval(null)}
        title={reviewingApproval?.title ?? 'Approval Review'}
        subtitle={
          reviewingApproval
            ? `${AGENTS_BY_ID[reviewingApproval.fromAgent].name} · ${reviewingApproval.riskLevel
            }`
            : undefined
        }
      >
        {reviewingApproval && (
          <div className="space-y-4">
            <p className="font-body text-sm text-chalk-200 font-light leading-relaxed">
              {reviewingApproval.summary}
            </p>

            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-amber-bright">
                Governance &amp; Impact Scope
              </div>
              <ul className="space-y-2">
                {reviewingApproval.scopeDetails.map((detail, idx) => (
                  <li
                    key={idx}
                    className="flex items-start space-x-2 text-xs text-chalk-300 font-light leading-relaxed"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-glow mt-1.5 shrink-0" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const targetAgent = reviewingApproval.fromAgent;
                  setReviewingApproval(null);
                  openAgentWorkspace(targetAgent);
                }}
                className="font-mono text-xs text-amber-bright hover:text-chalk-50 transition-colors"
              >
                Inspect {AGENTS_BY_ID[reviewingApproval.fromAgent].shortName}{' '}
                Workspace →
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resolveApproval(reviewingApproval.id, 'rejected');
                    setReviewingApproval(null);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.1] hover:border-rose-400/40 text-xs text-chalk-200 hover:text-rose-200 transition-colors"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resolveApproval(reviewingApproval.id, 'approved');
                    setReviewingApproval(null);
                  }}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-b from-[#f5a354] to-[#d4712a] text-graphite-950 font-medium text-xs shadow-[0_4px_18px_rgba(242,156,80,0.4)]"
                >
                  <span>Approve Action</span>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </div>
        )}
      </NativeModalDialog>

      <NativeModalDialog
        open={Boolean(previewingDeliverable)}
        onClose={() => setPreviewingDeliverable(null)}
        title={previewingDeliverable?.title ?? 'Deliverable Preview'}
        subtitle={
          previewingDeliverable
            ? `${previewingDeliverable.agentName ?? 'NovaMind Specialist'} · ${previewingDeliverable.outputType ??
            previewingDeliverable.format
            }`
            : undefined
        }
      >
        {previewingDeliverable && (
          <div className="space-y-4">
            <p className="font-body text-sm text-chalk-300 font-light leading-relaxed">
              {previewingDeliverable.summary}
            </p>

            <div className="space-y-3 max-h-[46vh] overflow-y-auto pr-1">
              {previewingDeliverable.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.07] space-y-1.5"
                >
                  <h2 className="font-mono text-[11px] uppercase tracking-wider text-amber-bright">
                    {sec.heading}
                  </h2>
                  <p className="font-body text-xs sm:text-[13px] text-chalk-200 font-light leading-relaxed">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {previewingDeliverable.agentId &&
                previewingDeliverable.agentId !== 'orchestrator' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewingDeliverable.agentId!;
                      setPreviewingDeliverable(null);
                      openAgentWorkspace(target);
                    }}
                    className="font-mono text-xs text-amber-bright hover:text-chalk-50"
                  >
                    Open {previewingDeliverable.agentName} Workspace →
                  </button>
                )}

              <button
                type="button"
                onClick={() =>
                  downloadDeliverableMarkdown(previewingDeliverable)
                }
                className="ml-auto inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-amber-glow/15 hover:bg-amber-glow text-amber-bright hover:text-graphite-950 border border-amber-glow/55 text-xs font-mono uppercase tracking-wider transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .MD</span>
              </button>
            </div>
          </div>
        )}
      </NativeModalDialog>
    </main>
  );
}
