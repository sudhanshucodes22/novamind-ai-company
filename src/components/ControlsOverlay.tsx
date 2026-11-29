import React, { useId, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { BRAND_NAME } from './Navigation';
import LivingWorkforceSection from './LivingWorkforceSection';
import { useWorkspaceTransition } from './WorkspaceTransition';

gsap.registerPlugin(ScrollTrigger);

/**
 * Studio-lit 3D isometric metallic & glass cube emblems matching the brushed
 * titanium and warm copper-amber visual language used across NovaMind.
 */
function StepCubeVisual({ step }: { step: 1 | 2 | 3 }) {
  const uid = useId().replace(/:/g, '');
  const p = `step-cube-${step}-${uid}`;

  return (
    <svg
      width="62"
      height="62"
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${p}-top`}
          x1="20"
          y1="10"
          x2="60"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0%"
            stopColor={step === 2 ? '#FFE7C4' : '#F4F6FA'}
          />
          <stop
            offset="55%"
            stopColor={step === 2 ? '#F2A154' : '#9AA3B2'}
          />
          <stop
            offset="100%"
            stopColor={step === 2 ? '#B75D21' : '#525866'}
          />
        </linearGradient>

        <linearGradient
          id={`${p}-left`}
          x1="14"
          y1="26"
          x2="40"
          y2="68"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0%"
            stopColor={step === 2 ? '#D97B35' : '#6F7787'}
          />
          <stop
            offset="100%"
            stopColor={step === 2 ? '#3A1D0D' : '#1E2028'}
          />
        </linearGradient>

        <linearGradient
          id={`${p}-right`}
          x1="40"
          y1="26"
          x2="66"
          y2="68"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0%"
            stopColor={step === 2 ? '#8D4416' : '#3C414E'}
          />
          <stop offset="100%" stopColor="#0E0F14" />
        </linearGradient>

        <radialGradient id={`${p}-floor`} cx="50%" cy="55%" r="48%">
          <stop
            offset="0%"
            stopColor={step === 2 ? '#F29C50' : '#FFFFFF'}
            stopOpacity={step === 2 ? '0.32' : '0.16'}
          />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft grounded floor reflection */}
      <ellipse cx="40" cy="67" rx="26" ry="7" fill={`url(#${p}-floor)`} />

      {step === 1 && (
        <g>
          {/* Main brushed dark-titanium cube */}
          <polygon
            points="40,14 64,27 40,40 16,27"
            fill={`url(#${p}-top)`}
          />
          <polygon
            points="16,27 40,40 40,66 16,53"
            fill={`url(#${p}-left)`}
          />
          <polygon
            points="40,40 64,27 64,53 40,66"
            fill={`url(#${p}-right)`}
          />
          {/* Precision bevel edges */}
          <path
            d="M16 27 L40 40 L64 27 M40 40 V66"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            points="40,14 64,27 64,53 40,66 16,53 16,27"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
            fill="none"
          />
          {/* Luminous founder command spark nested on top facet */}
          <polygon
            points="40,21 48,26 40,31 32,26"
            fill="#F29C50"
            fillOpacity="0.92"
          />
          <path
            d="M40 18 L41.6 24.4 L48 26 L41.6 27.6 L40 34 L38.4 27.6 L32 26 L38.4 24.4 Z"
            fill="#FFF7ED"
          />
        </g>
      )}

      {step === 2 && (
        <g>
          {/* Outer dark obsidian frame cube */}
          <polygon
            points="40,12 66,26 40,40 14,26"
            fill="rgba(255,255,255,0.06)"
            stroke="rgba(242,156,80,0.42)"
            strokeWidth="1.1"
          />
          <polygon
            points="14,26 40,40 40,68 14,54"
            fill="rgba(22,17,15,0.72)"
            stroke="rgba(242,156,80,0.24)"
            strokeWidth="1"
          />
          <polygon
            points="40,40 66,26 66,54 40,68"
            fill="rgba(12,10,12,0.84)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
          {/* Floating inner copper-amber core cube */}
          <polygon
            points="40,22 54,30 40,38 26,30"
            fill={`url(#${p}-top)`}
          />
          <polygon
            points="26,30 40,38 40,55 26,47"
            fill={`url(#${p}-left)`}
          />
          <polygon
            points="40,38 54,30 54,47 40,55"
            fill={`url(#${p}-right)`}
          />
          <path
            d="M26 30 L40 38 L54 30 M40 38 V55"
            stroke="rgba(255,244,228,0.68)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          {/* Corner micro-nodes */}
          <circle cx="14" cy="26" r="2.2" fill="#F29C50" />
          <circle cx="66" cy="26" r="2.2" fill="#F29C50" />
          <circle cx="40" cy="68" r="2.2" fill="#FFE7C4" />
        </g>
      )}

      {step === 3 && (
        <g>
          {/* Base metallic cube slab */}
          <polygon
            points="40,35 63,47 40,59 17,47"
            fill={`url(#${p}-top)`}
            fillOpacity="0.9"
          />
          <polygon
            points="17,47 40,59 40,67 17,55"
            fill={`url(#${p}-left)`}
          />
          <polygon
            points="40,59 63,47 63,55 40,67"
            fill={`url(#${p}-right)`}
          />

          {/* Mid translucent steel layer */}
          <polygon
            points="40,24 61,35 40,46 19,35"
            fill="rgba(180,190,208,0.28)"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth="1.1"
          />
          <polygon
            points="19,35 40,46 40,51 19,40"
            fill="rgba(110,118,136,0.45)"
          />
          <polygon
            points="40,46 61,35 61,40 40,51"
            fill="rgba(45,48,60,0.65)"
          />

          {/* Top luminous glass deliverable plane */}
          <polygon
            points="40,13 59,23 40,33 21,23"
            fill="rgba(255,255,255,0.16)"
            stroke="#FFF4E6"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <polygon
            points="21,23 40,33 40,37 21,27"
            fill="rgba(242,156,80,0.45)"
          />
          <polygon
            points="40,33 59,23 59,27 40,37"
            fill="rgba(184,90,30,0.55)"
          />
          {/* Amber verified check dot */}
          <circle cx="40" cy="23" r="2.6" fill="#F29C50" />
        </g>
      )}
    </svg>
  );
}

interface CubeStepCardProps {
  step: 1 | 2 | 3;
  numeral: string;
  stageTag: string;
  title: string;
  description: string;
  metaLabel: string;
  actionLabel: string;
  featured?: boolean;
  href?: string;
  onNavigate?: (path: string) => void;
  onActionClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

function CubeStepCard({
  step,
  numeral,
  stageTag,
  title,
  description,
  metaLabel,
  actionLabel,
  featured = false,
  href,
  onNavigate,
  onActionClick,
}: CubeStepCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = el.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const rx = ((0.5 - yPct / 100) * 6).toFixed(2);
    const ry = ((xPct / 100 - 0.5) * 6).toFixed(2);
    el.style.setProperty('--mx', `${xPct.toFixed(1)}%`);
    el.style.setProperty('--my', `${yPct.toFixed(1)}%`);
    el.style.setProperty('--rx', `${rx}deg`);
    el.style.setProperty('--ry', `${ry}deg`);
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '28%');
    el.style.setProperty('--my', '12%');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <div className="how-cube-reveal how-cube-scene h-full">
      <div
        ref={cardRef}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
        className={`spotlight-card how-cube-box group h-full p-7 sm:p-8 flex flex-col justify-between min-h-[312px] ${featured ? 'how-cube-box-featured' : ''
          }`}
      >
        {/* Top Row: 3D Cube Emblem + Stage Pill */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${featured
                ? 'bg-[#1a120d]/90 border-amber-glow/30 shadow-[inset_0_1px_0_rgba(255,236,214,0.18)]'
                : 'bg-[#0b0c11]/90 border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
                }`}
            >
              <StepCubeVisual step={step} />
            </div>

            <div className="text-right space-y-1.5">
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-[0.14em] ${featured
                  ? 'border-amber-glow/35 bg-amber-glow/10 text-amber-bright'
                  : 'border-white/[0.1] bg-white/[0.03] text-chalk-300'
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${featured ? 'bg-amber-bright' : 'bg-white/45'
                    }`}
                />
                <span>{stageTag}</span>
              </div>
              <div
                className={`font-display text-2xl font-semibold tracking-tight ${featured ? 'text-amber-glow' : 'text-white/30'
                  }`}
              >
                {numeral}
              </div>
            </div>
          </div>

          <h3 className="font-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-white leading-snug mb-3">
            {title}
          </h3>
          <p className="font-body text-[14.5px] text-chalk-300 leading-[1.62]">
            {description}
          </p>
        </div>

        {/* Bottom Machined Metadata Hairline */}
        <div className="mt-7 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[0.11em]">
          <span className="text-chalk-400 truncate">{metaLabel}</span>
          {href ? (
            <a
              href={href}
              onClick={(e) => {
                if (
                  onNavigate &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !e.altKey &&
                  e.button === 0
                ) {
                  e.preventDefault();
                  onNavigate(href);
                }
              }}
              className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap text-chalk-200 hover:text-amber-bright transition-colors"
            >
              <span>{actionLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-amber-glow transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onActionClick}
              className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap text-amber-bright hover:text-white transition-colors"
            >
              <span>{actionLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ControlsOverlay({
  onNavigate,
}: {
  onNavigate?: (path: string) => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { openAgentWorkspace } = useWorkspaceTransition();

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const boxes = section.querySelectorAll<HTMLElement>('.how-cube-reveal');
      if (!boxes.length) return;

      gsap.fromTo(
        boxes,
        {
          autoAlpha: 0,
          y: 38,
          scale: 0.94,
        },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.58,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 90%',
            toggleActions: 'play none none reverse',
            invalidateOnRefresh: true,
          },
        }
      );
    });

    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set(section.querySelectorAll('.how-cube-reveal'), {
        autoAlpha: 1,
        y: 0,
        scale: 1,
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

  const handleFocusObjective = () => {
    const commandBox = document.getElementById('founder-command');
    if (commandBox) {
      commandBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        commandBox.querySelector<HTMLInputElement>('input')?.focus();
      }, 450);
    }
  };

  return (
    <div className="relative z-10">
      {/* PART 2: THE LIVING AI WORKFORCE SPATIAL CONSTELLATION */}
      <LivingWorkforceSection />

      {/* HOW IT WORKS — 3D OBSIDIAN CUBE ARCHITECTURE */}
      <section
        id="how-it-works"
        ref={sectionRef}
        aria-labelledby="how-it-works-heading"
        className="max-w-[1400px] mx-auto px-6 sm:px-10 md:px-14 py-16 md:py-24 hairline-border-t scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.18em] uppercase text-chalk-400">
              <span className="w-5 h-[1px] bg-amber-glow/65" />
              <span>How It Works</span>
            </div>
            <h2
              id="how-it-works-heading"
              className="section-headline text-chalk-50"
            >
              One objective.{' '}
              <span className="text-amber-bright">Coordinated</span> execution.
            </h2>
          </div>
          <a
            href="/how-it-works"
            onClick={(e) => {
              if (
                onNavigate &&
                !e.metaKey &&
                !e.ctrlKey &&
                !e.shiftKey &&
                !e.altKey &&
                e.button === 0
              ) {
                e.preventDefault();
                onNavigate('/how-it-works');
              }
            }}
            className="group inline-flex items-center space-x-2 text-xs font-mono uppercase tracking-[0.14em] text-chalk-300 hover:text-amber-bright transition-colors"
          >
            <span>See Full Flow</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-amber-glow transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>

        {/* 3D Cube Steps with Horizontal Execution Conduits */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden md:grid grid-cols-3 gap-7 lg:gap-9 absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none z-0"
          >
            <div className="relative">
              <div className="absolute -right-7 lg:-right-9 top-1/2 -translate-y-1/2 w-7 lg:w-9 flex items-center justify-center">
                <span className="w-full h-[1px] bg-gradient-to-r from-white/15 via-amber-glow/55 to-amber-glow/20" />
                <span className="absolute w-1.5 h-1.5 rounded-full bg-amber-glow shadow-[0_0_8px_rgba(242,156,80,0.8)]" />
              </div>
            </div>
            <div className="relative">
              <div className="absolute -right-7 lg:-right-9 top-1/2 -translate-y-1/2 w-7 lg:w-9 flex items-center justify-center">
                <span className="w-full h-[1px] bg-gradient-to-r from-amber-glow/35 via-amber-glow/55 to-white/15" />
                <span className="absolute w-1.5 h-1.5 rounded-full bg-amber-glow shadow-[0_0_8px_rgba(242,156,80,0.8)]" />
              </div>
            </div>
            <div />
          </div>

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-9 pb-3">
            <CubeStepCard
              step={1}
              numeral="01"
              stageTag="Intent"
              title="Founder defines an objective"
              description="State what needs to be researched, engineered, budgeted, or launched in plain language—or task any specialist directly."
              metaLabel="Plain-language command"
              actionLabel="Set Objective"
              onActionClick={handleFocusObjective}
            />

            <CubeStepCard
              step={2}
              numeral="02"
              stageTag="Orchestration"
              title="AI CEO / Orchestrator delegates"
              description="Objectives are decomposed and routed across your six connected specialists with live status signals and shared context."
              metaLabel="6 connected specialists"
              actionLabel="Open AI CEO"
              featured
              onActionClick={(e) =>
                openAgentWorkspace('orchestrator', e.currentTarget)
              }
            />

            <CubeStepCard
              step={3}
              numeral="03"
              stageTag="Delivery"
              title="Inspect deliverables in each workspace"
              description="Zoom into any employee’s dedicated workspace to inspect sources, verified code, campaign plans, financial models, and timelines."
              metaLabel="Direct workspace audit"
              actionLabel="View Workforce"
              href="/ai-workforce"
              onNavigate={onNavigate}
            />
          </div>
        </div>
      </section>

      {/* MINIMAL FOOTER */}
      <footer
        id="about"
        className="max-w-[1400px] mx-auto px-6 sm:px-10 md:px-14 py-10 hairline-border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-chalk-400 font-body"
      >
        <div className="flex items-center space-x-3">
          <span className="font-display font-medium text-chalk-200">
            {BRAND_NAME}
          </span>
          <span>—</span>
          <span>Autonomous AI Startup Platform</span>
        </div>
        <div className="font-mono text-[11px] text-chalk-400">
          Built for founders operating lean, high-output companies.
        </div>
      </footer>
    </div>
  );
}
