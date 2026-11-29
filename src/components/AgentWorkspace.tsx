import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  AGENTS_BY_ID,
  SPECIALIST_AGENTS,
  type AgentExecutionStatus,
  type AgentId,
  type DeliverableArtifact,
  type EngineerWorkspaceData,
  type FinanceWorkspaceData,
  type HRWorkspaceData,
  type MarketingWorkspaceData,
  type OperationsWorkspaceData,
  type ResearcherWorkspaceData,
} from '../data/agents';
import { useCompany } from '../context/CompanyContext';
import { useWorkspaceTransition } from './WorkspaceTransition';
import JarvisAgentConsole from './JarvisAgentConsole';
import {
  AnimatedBar,
  AnimatedMetric,
  RadialGauge,
  SpotlightCard,
} from './MotionPrimitives';

const WORKSPACE_ACCENTS: Record<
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

function getWorkspaceStatusMeta(status: AgentExecutionStatus) {
  switch (status) {
    case 'assigned':
      return {
        label: 'Assigned',
        pillClass:
          'bg-amber-bright/15 border-amber-bright/45 text-amber-bright',
        dotClass: 'bg-amber-bright animate-ping',
      };
    case 'working':
      return {
        label: 'Executing',
        pillClass: 'bg-amber-glow/15 border-amber-glow/45 text-amber-bright',
        dotClass: 'bg-amber-bright animate-pulse',
      };
    case 'completed':
      return {
        label: 'Completed',
        pillClass:
          'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
        dotClass: 'bg-emerald-400',
      };
    case 'failed':
      return {
        label: 'Halted',
        pillClass: 'bg-rose-500/15 border-rose-400/45 text-rose-300',
        dotClass: 'bg-rose-400',
      };
    default:
      return {
        label: 'Ready',
        pillClass: 'bg-white/[0.05] border-white/[0.14] text-chalk-100',
        dotClass: 'bg-emerald-400',
      };
  }
}

function downloadMarkdown(doc: DeliverableArtifact) {
  const lines = [
    `# ${doc.title}`,
    ``,
    `- **Author**: ${doc.agentName ?? 'NovaMind Specialist'}`,
    `- **Format**: ${doc.format}`,
    `- **Updated**: ${doc.updatedAt}`,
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

export default function AgentWorkspace({ agentId }: { agentId: AgentId }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const agent = AGENTS_BY_ID[agentId];
  const accent = WORKSPACE_ACCENTS[agentId];

  const {
    backendEngine,
    agentStates,
    assignTaskToAgent,
    submitCompanyObjective,
    pendingJarvisMissions,
    consumePendingJarvisMission,
    syncPersistedDeliverable,
  } = useCompany();
  const { openAgentWorkspace } = useWorkspaceTransition();

  const live = agentStates[agentId];

  const [activeSection, setActiveSection] = useState<
    'console' | 'insights' | 'deliverables'
  >('console');
  const [selectedDeliverableId, setSelectedDeliverableId] = useState<string>(
    live.deliverables[0]?.id ?? ''
  );
  const [selectedCodeTab, setSelectedCodeTab] = useState(0);
  const [selectedDraftId, setSelectedDraftId] = useState('draft-1');
  const [selectedJdId, setSelectedJdId] = useState('jd-1');

  useEffect(() => {
    if (live.deliverables.length > 0) {
      setSelectedDeliverableId(live.deliverables[0].id);
    }
  }, [agentId, live.deliverables]);

  useEffect(() => {
    setSelectedCodeTab(0);
    setActiveSection('console');
  }, [agentId]);

  useEffect(() => {
    const handleScroll = () => {
      const deliverablesEl = document.getElementById('ws-deliverables');
      const snapshotEl = document.getElementById('ws-snapshot');
      if (deliverablesEl && deliverablesEl.getBoundingClientRect().top <= 260) {
        setActiveSection('deliverables');
      } else if (snapshotEl && snapshotEl.getBoundingClientRect().top <= 260) {
        setActiveSection('insights');
      } else {
        setActiveSection('console');
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [agentId]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const panels = root.querySelectorAll('.ws-stagger');
    gsap.fromTo(
      panels,
      { opacity: 0, y: 12 },
      {
        opacity: 1,
        y: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      }
    );
  }, [agentId]);

  const handleDispatchFromConsole = (prompt: string) => {
    if (agentId === 'orchestrator') {
      submitCompanyObjective(prompt);
    } else {
      assignTaskToAgent(agentId, prompt, 'founder_direct', {
        skipDeliverableGeneration: true,
      });
    }
  };

  const activeDeliverable =
    live.deliverables.find((d) => d.id === selectedDeliverableId) ??
    live.deliverables[0];

  const statusMeta = getWorkspaceStatusMeta(live.status);
  const progressPercent = Math.min(
    100,
    Math.max(
      live.status === 'completed' ? 100 : 14,
      Math.round((live.activeStepIndex / Math.max(live.totalSteps, 1)) * 100)
    )
  );

  const scrollToSection = (
    elementId: string,
    section: 'console' | 'insights' | 'deliverables'
  ) => {
    setActiveSection(section);
    if (typeof document !== 'undefined') {
      document.getElementById(elementId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <main
      ref={containerRef}
      className="relative z-10 flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-8 lg:px-12 pt-2 pb-24"
    >
      {/* Subtle Spatial Dot Field */}
      <div
        className="pointer-events-none fixed inset-0 spatial-dot-field opacity-35 z-0"
        aria-hidden="true"
      />

      {/* COMPACT SINGLE TOP WORKSPACE TOOLBAR */}
      <div className="ws-stagger relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={(ev) => openAgentWorkspace('orchestrator', ev.currentTarget)}
            className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-[12.5px] font-display font-semibold bg-white/[0.05] hover:bg-amber-glow/20 border border-white/[0.12] hover:border-amber-glow/45 text-white transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-bright" />
            <span>AI CEO</span>
          </button>

          <nav
            aria-label="Switch AI Specialist Workspace"
            className="no-scrollbar overflow-x-auto flex items-center gap-1.5"
          >
            {SPECIALIST_AGENTS.map((item) => {
              const isCurrent = item.agentId === agentId;
              const itemAccent = WORKSPACE_ACCENTS[item.agentId];
              const itemState = agentStates[item.agentId];
              const isBusy =
                itemState.status === 'working' ||
                itemState.status === 'assigned';

              return (
                <button
                  key={item.agentId}
                  type="button"
                  onClick={(ev) => {
                    if (!isCurrent) {
                      openAgentWorkspace(item.agentId, ev.currentTarget);
                    }
                  }}
                  className={`shrink-0 inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full font-display text-[12.5px] font-semibold transition-all border cursor-pointer ${isCurrent
                    ? itemAccent.pillClass
                    : 'bg-white/[0.03] border-white/[0.08] text-chalk-300 hover:text-white hover:border-white/[0.2]'
                    }`}
                >
                  <span>{item.shortName}</span>
                  {isBusy && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-bright animate-pulse" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 3-Mode Section Jump Bar */}
        <nav
          aria-label="Workspace sections"
          className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-white/[0.035] border border-white/[0.1] self-start xl:self-auto shrink-0"
        >
          <button
            type="button"
            onClick={() => scrollToSection('ws-console', 'console')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-display text-[12.5px] font-bold transition-all cursor-pointer ${activeSection === 'console'
              ? 'bg-gradient-to-b from-[#f7ac5c] to-[#d97228] text-graphite-950 shadow-[0_4px_16px_rgba(242,156,80,0.38)]'
              : 'text-chalk-200 hover:text-white hover:bg-white/[0.06]'
              }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>JARVIS Console</span>
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('ws-snapshot', 'insights')}
            className={`px-3.5 py-1.5 rounded-xl font-display text-[12.5px] font-bold transition-all cursor-pointer ${activeSection === 'insights'
              ? 'bg-gradient-to-b from-[#f7ac5c] to-[#d97228] text-graphite-950 shadow-[0_4px_16px_rgba(242,156,80,0.38)]'
              : 'text-chalk-200 hover:text-white hover:bg-white/[0.06]'
              }`}
          >
            Insights
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('ws-deliverables', 'deliverables')}
            className={`px-3.5 py-1.5 rounded-xl font-display text-[12.5px] font-bold transition-all cursor-pointer ${activeSection === 'deliverables'
              ? 'bg-gradient-to-b from-[#f7ac5c] to-[#d97228] text-graphite-950 shadow-[0_4px_16px_rgba(242,156,80,0.38)]'
              : 'text-chalk-200 hover:text-white hover:bg-white/[0.06]'
              }`}
          >
            Deliverables ({live.deliverables.length})
          </button>
        </nav>
      </div>

      {/* PRIMARY STAGE + SPACIOUS VISUAL INTELLIGENCE */}
      <div className="ws-stagger relative z-10 mt-1 space-y-24">
        {/* SECTION 0: FULL-HEIGHT JARVIS AGENT CONSOLE */}
        <section id="ws-console" className="scroll-mt-24 space-y-4">
          <JarvisAgentConsole
            agent={agent}
            accent={accent}
            backendEngine={backendEngine}
            pendingMission={pendingJarvisMissions[agentId]}
            onConsumePendingMission={() => consumePendingJarvisMission(agentId)}
            onSyncDeliverable={syncPersistedDeliverable}
            onDispatchTask={handleDispatchFromConsole}
            onOpenDeliverables={() =>
              scrollToSection('ws-deliverables', 'deliverables')
            }
          />

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => scrollToSection('ws-snapshot', 'insights')}
              className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.12] hover:border-amber-glow/45 text-chalk-100 hover:text-white font-display text-[13px] font-semibold transition-all cursor-pointer"
            >
              <span>Scroll for live visual metrics &amp; ready files</span>
              <ArrowDown className="w-3.5 h-3.5 text-amber-bright" />
            </button>
          </div>
        </section>

        {/* SECTION 1: LIVE PULSE (OPEN AIRY TELEMETRY BAR) */}
        <section id="ws-snapshot" className="scroll-mt-24 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold text-white tracking-[-0.025em]">
              Live Pulse
            </h2>

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${statusMeta.pillClass}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`} />
              <span>{statusMeta.label}</span>
            </div>
          </div>

          <SpotlightCard
            as="div"
            spotColor={accent.glow.replace('0.36', '0.22')}
            className="how-cube-box rounded-3xl p-6 sm:p-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
              {/* Left: Radial Live Gauge + Current Focus */}
              <div className="lg:col-span-5 flex items-center gap-5">
                <RadialGauge
                  percent={progressPercent}
                  size={96}
                  strokeWidth={8}
                  color={accent.hex}
                  glow={accent.glow}
                  sublabel="LIVE"
                />
                <div className="min-w-0 space-y-1.5">
                  <div
                    className={`font-mono text-[11px] font-semibold uppercase tracking-[0.14em] ${accent.textClass}`}
                  >
                    Stage {Math.max(1, live.activeStepIndex)} / {live.totalSteps}
                  </div>
                  <p className="font-display text-[17px] sm:text-[18.5px] font-bold text-white leading-snug line-clamp-2">
                    {live.currentTask}
                  </p>
                </div>
              </div>

              {/* Middle: Concise Focus Area Chips */}
              <div className="lg:col-span-4 space-y-2.5 lg:border-l lg:border-white/[0.08] lg:pl-7">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.15em] text-chalk-400">
                  Focus Areas
                </div>
                <div className="flex flex-wrap gap-2">
                  {agent.responsibilities.slice(0, 3).map((item, idx) => {
                    const shortLabel = item
                      .split(',')[0]
                      .trim()
                      .split(/\s+/)
                      .slice(0, 4)
                      .join(' ')
                      .replace(/\s+(and|or|of|for|with|in|on|to)$/i, '');
                    return (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.09] font-body text-[13px] font-medium text-chalk-100"
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${accent.textClass}`}
                        />
                        <span>{shortLabel}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Right: Quick Stat Pills + AI CEO Action */}
              <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col items-stretch gap-3 lg:border-l lg:border-white/[0.08] lg:pl-7">
                <div className="grid grid-cols-2 gap-2.5 flex-1">
                  <div className="rounded-xl bg-white/[0.035] border border-white/[0.08] px-3.5 py-2.5 text-center">
                    <AnimatedMetric
                      value={String(live.deliverables.length)}
                      className="font-display text-[22px] font-extrabold text-white block leading-none"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-400 mt-1 block">
                      Files
                    </span>
                  </div>
                  <div className="rounded-xl bg-white/[0.035] border border-white/[0.08] px-3.5 py-2.5 text-center">
                    <AnimatedMetric
                      value={String(live.timeline.length)}
                      className="font-display text-[22px] font-extrabold text-white block leading-none"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-chalk-400 mt-1 block">
                      Syncs
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(ev) =>
                    openAgentWorkspace('orchestrator', ev.currentTarget)
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-amber-glow/20 border border-white/[0.12] hover:border-amber-glow/45 font-display text-[13px] font-bold text-white transition-all cursor-pointer"
                >
                  <span>AI CEO</span>
                  <ArrowUpRight className="w-4 h-4 text-amber-bright" />
                </button>
              </div>
            </div>
          </SpotlightCard>
        </section>

        {/* SECTION 2: VISUAL SNAPSHOT */}
        <section id="ws-insights" className="scroll-mt-24 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold text-white tracking-[-0.025em]">
              Visual Snapshot
            </h2>
            <span
              className={`font-mono text-[11px] font-semibold uppercase tracking-[0.16em] ${accent.textClass}`}
            >
              {agent.department}
            </span>
          </div>

          <div className="space-y-10">
            {agent.workspaceData.kind === 'researcher' && (
              <ResearcherModules data={agent.workspaceData} accent={accent} />
            )}

            {agent.workspaceData.kind === 'engineer' && (
              <EngineerModules
                data={agent.workspaceData}
                selectedTab={selectedCodeTab}
                onSelectTab={setSelectedCodeTab}
                accent={accent}
              />
            )}

            {agent.workspaceData.kind === 'marketing' && (
              <MarketingModules
                data={agent.workspaceData}
                selectedDraftId={selectedDraftId}
                onSelectDraft={setSelectedDraftId}
                accent={accent}
              />
            )}

            {agent.workspaceData.kind === 'finance' && (
              <FinanceModules data={agent.workspaceData} accent={accent} />
            )}

            {agent.workspaceData.kind === 'hr' && (
              <HRModules
                data={agent.workspaceData}
                selectedJdId={selectedJdId}
                onSelectJd={setSelectedJdId}
                accent={accent}
              />
            )}

            {agent.workspaceData.kind === 'operations' && (
              <OperationsModules data={agent.workspaceData} accent={accent} />
            )}
          </div>
        </section>

        {/* SECTION 3: READY FILES */}
        <section id="ws-deliverables" className="scroll-mt-24 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[26px] sm:text-[32px] font-extrabold text-white tracking-[-0.025em]">
              Ready Files ({live.deliverables.length})
            </h2>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {live.deliverables.map((doc) => {
              const isSelected = activeDeliverable?.id === doc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDeliverableId(doc.id)}
                  className={`inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl font-display text-[14px] font-semibold transition-all border cursor-pointer ${isSelected
                    ? `${accent.pillClass} shadow-[0_0_20px_rgba(242,156,80,0.16)]`
                    : 'bg-white/[0.03] border-white/[0.09] text-chalk-200 hover:text-white hover:border-white/[0.2]'
                    }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate max-w-[280px]">{doc.title}</span>
                </button>
              );
            })}
          </div>

          {activeDeliverable && (
            <SpotlightCard
              as="article"
              tilt={false}
              spotColor={accent.glow.replace('0.36', '0.18')}
              className="how-cube-box rounded-3xl p-7 sm:p-10 space-y-7"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="space-y-2">
                  <div
                    className={`font-mono text-[11px] font-semibold uppercase tracking-[0.15em] ${accent.textClass}`}
                  >
                    {activeDeliverable.format} · {activeDeliverable.updatedAt}
                  </div>
                  <h3 className="font-display text-[24px] sm:text-[28px] font-extrabold text-white leading-tight">
                    {activeDeliverable.title}
                  </h3>
                  <p className="font-body text-[15.5px] text-chalk-200 leading-relaxed max-w-3xl">
                    {activeDeliverable.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => downloadMarkdown(activeDeliverable)}
                  className="inline-flex items-center gap-2 shrink-0 px-5 py-2.5 rounded-full bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 font-display font-bold text-[13.5px] shadow-[0_6px_22px_rgba(242,156,80,0.35)] transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .MD</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeDeliverable.sections.map((sec, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white/[0.025] border border-white/[0.08] p-5 space-y-2"
                  >
                    <h4
                      className={`font-mono text-[12px] font-semibold uppercase tracking-[0.14em] ${accent.textClass}`}
                    >
                      {sec.heading}
                    </h4>
                    <p className="font-body text-[15px] text-chalk-100 leading-[1.6]">
                      {sec.body}
                    </p>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          )}
        </section>
      </div>
    </main>
  );
}

/* ============================================================================
   ROLE-SPECIFIC KEY INSIGHTS SUB-MODULES
   ============================================================================ */

type AccentToken = (typeof WORKSPACE_ACCENTS)[AgentId];

const RESEARCH_KPI_CARDS = [
  {
    value: '2.4×',
    label: 'Longer Retention',
    subtitle: 'Structured outputs beat plain chat',
    percent: 86,
  },
  {
    value: '100%',
    label: 'Live Step Trace',
    subtitle: 'Every tool action stays visible',
    percent: 100,
  },
  {
    value: '4-in-1',
    label: 'Unified Ops',
    subtitle: 'Research, code, growth & finance',
    percent: 92,
  },
];

const COMPETITOR_SCORES = [42, 58, 64, 51];

function extractConfidencePercent(relevance: string, fallbackIdx: number): number {
  const match = relevance.match(/(\d+)\s*%/);
  if (match) return Number.parseInt(match[1], 10);
  return Math.max(78, 95 - fallbackIdx * 4);
}

function ResearcherModules({
  data,
  accent,
}: {
  data: ResearcherWorkspaceData;
  accent: AccentToken;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const highlighted =
    data.competitorMatrix[selectedIdx] ?? data.competitorMatrix[0];

  return (
    <>
      {/* 1. 3 Giant Animated Visual KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {RESEARCH_KPI_CARDS.map((card) => (
          <SpotlightCard
            key={card.label}
            spotColor={accent.glow.replace('0.36', '0.24')}
            className="how-cube-box rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <AnimatedMetric
                value={card.value}
                className="font-display text-[36px] sm:text-[42px] font-extrabold leading-none tracking-tight block"
                style={{ color: accent.hex }}
              />
              <div className="font-display text-[18px] font-bold text-white pt-1">
                {card.label}
              </div>
              <p className="font-body text-[14px] text-chalk-300">
                {card.subtitle}
              </p>
            </div>
            <AnimatedBar
              percent={card.percent}
              color={accent.hex}
              glow={accent.glow}
              heightClass="h-2"
            />
          </SpotlightCard>
        ))}
      </section>

      {/* 2. Interactive Animated Competitor Benchmark Chart */}
      <SpotlightCard
        as="section"
        tilt={false}
        spotColor={accent.glow.replace('0.36', '0.18')}
        className="how-cube-box rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div>
            <h3 className="font-display text-[22px] font-extrabold text-white tracking-[-0.02em]">
              Market Capability Score
            </h3>
            <p className="font-body text-[14px] text-chalk-300 mt-0.5">
              Hover or tap any row to inspect the strategic gap
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-glow/15 border border-amber-glow/35 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-bright">
            <Sparkles className="w-3.5 h-3.5" />
            <span>NovaMind 96%</span>
          </span>
        </div>

        <div className="space-y-3.5">
          {/* NovaMind Reference Bar */}
          <div
            style={{
              borderColor: `${accent.hex}55`,
              backgroundColor: 'rgba(255,255,255,0.04)',
            }}
            className="rounded-2xl border p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-display text-[16px] font-extrabold text-white">
                  NovaMind
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-mono text-[10.5px] font-semibold ${accent.pillClass}`}
                >
                  All 7 AI Roles Unified
                </span>
              </div>
              <span
                className="font-mono text-[14px] font-bold"
                style={{ color: accent.hex }}
              >
                96%
              </span>
            </div>
            <AnimatedBar
              percent={96}
              color={accent.hex}
              glow={accent.glow}
              heightClass="h-3"
            />
          </div>

          {/* Competitor Bars */}
          {data.competitorMatrix.map((row, idx) => {
            const score = COMPETITOR_SCORES[idx] ?? 50;
            const isActive = selectedIdx === idx;
            return (
              <button
                key={row.competitor}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                onMouseEnter={() => setSelectedIdx(idx)}
                className={`w-full text-left rounded-2xl border p-4 space-y-2.5 transition-all cursor-pointer ${isActive
                  ? 'bg-white/[0.06] border-amber-glow/45 shadow-[0_0_24px_rgba(242,156,80,0.12)]'
                  : 'bg-white/[0.02] border-white/[0.08] hover:border-white/[0.18]'
                  }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display text-[15.5px] font-bold text-white">
                      {row.competitor}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.1] font-mono text-[11px] font-semibold text-amber-bright">
                      {row.pricingModel}
                    </span>
                  </div>
                  <span className="font-mono text-[13.5px] font-bold text-chalk-200">
                    {score}%
                  </span>
                </div>
                <AnimatedBar
                  percent={score}
                  color={isActive ? '#F29C50' : '#64748B'}
                  glow={isActive ? 'rgba(242,156,80,0.4)' : undefined}
                  heightClass="h-2"
                />
              </button>
            );
          })}
        </div>

        {highlighted && (
          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-bright shrink-0">
              Gap · {highlighted.competitor}
            </span>
            <p className="font-body text-[14.5px] text-chalk-100">
              {highlighted.keyGap}
            </p>
          </div>
        )}
      </SpotlightCard>

      {/* 3. Open 2-Column Signal Confidence Meters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-[20px] font-bold text-white">
            Signal Confidence
          </h3>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-chalk-400">
            {data.sources.length} Live Sources
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.sources.map((src, idx) => {
            const score = extractConfidencePercent(src.relevance, idx);
            return (
              <div
                key={src.id}
                className="rounded-2xl bg-white/[0.025] border border-white/[0.08] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-[15px] font-bold text-white line-clamp-1">
                    {src.title}
                  </span>
                  <span
                    className="font-mono text-[12px] font-bold shrink-0"
                    style={{ color: accent.hex }}
                  >
                    {score}%
                  </span>
                </div>
                <AnimatedBar
                  percent={score}
                  color={accent.hex}
                  glow={accent.glow}
                  heightClass="h-2"
                />
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

function EngineerModules({
  data,
  selectedTab,
  onSelectTab,
  accent,
}: {
  data: EngineerWorkspaceData;
  selectedTab: number;
  onSelectTab: (idx: number) => void;
  accent: AccentToken;
}) {
  const activeFile = data.codeFiles[selectedTab] ?? data.codeFiles[0];

  return (
    <>
      {/* 4 Animated Metric Tiles */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {data.buildMetrics.map((m) => (
          <SpotlightCard
            key={m.label}
            spotColor={accent.glow.replace('0.36', '0.22')}
            className="how-cube-box rounded-2xl p-5 space-y-1.5"
          >
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-chalk-400">
              {m.label}
            </div>
            <AnimatedMetric
              value={m.value}
              className="font-display text-[28px] font-extrabold text-white block"
            />
          </SpotlightCard>
        ))}
      </section>

      {/* Code Blueprint Viewer */}
      <SpotlightCard
        as="section"
        tilt={false}
        spotColor={accent.glow.replace('0.36', '0.18')}
        className="how-cube-box rounded-2xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <h3 className="font-display text-[22px] font-bold text-white">
            Code &amp; Architecture
          </h3>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 font-mono text-[11.5px] font-semibold text-emerald-300 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{activeFile.status}</span>
          </span>
        </div>

        <p className="font-body text-[15px] text-chalk-200 leading-relaxed">
          {data.architectureSummary}
        </p>

        <div className="flex flex-wrap gap-2">
          {data.codeFiles.map((file, idx) => (
            <button
              key={file.filename}
              type="button"
              onClick={() => onSelectTab(idx)}
              className={`px-3.5 py-2 rounded-xl font-mono text-[12px] font-semibold border transition-colors cursor-pointer ${selectedTab === idx
                ? accent.pillClass
                : 'bg-white/[0.03] border-white/[0.09] text-chalk-300 hover:text-white'
                }`}
            >
              {file.filename}
            </button>
          ))}
        </div>

        <pre className="p-5 rounded-xl bg-[#060609] border border-white/[0.1] overflow-x-auto font-mono text-[13px] leading-relaxed text-chalk-100">
          <code>{activeFile.code}</code>
        </pre>
      </SpotlightCard>

      {/* Animated Test Suite Progress Bars */}
      <SpotlightCard
        as="section"
        tilt={false}
        spotColor="rgba(52, 211, 153, 0.16)"
        className="how-cube-box rounded-2xl p-6 sm:p-7 space-y-4"
      >
        <h3 className="font-display text-[20px] font-bold text-white">
          Test Suites
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.testSuites.map((suite) => {
            const pct = Math.round(
              (suite.passed / Math.max(suite.total, 1)) * 100
            );
            return (
              <div
                key={suite.suite}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.09] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-mono text-[13px] font-semibold text-white truncate">
                      {suite.suite}
                    </span>
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-emerald-300 shrink-0">
                    {suite.passed}/{suite.total} · {suite.duration}
                  </span>
                </div>
                <AnimatedBar
                  percent={pct}
                  color="#34D399"
                  glow="rgba(52, 211, 153, 0.35)"
                  heightClass="h-2"
                />
              </div>
            );
          })}
        </div>
      </SpotlightCard>
    </>
  );
}

const MARKETING_IMPACT_SCORES = [92, 88, 95];

function MarketingModules({
  data,
  selectedDraftId,
  onSelectDraft,
  accent,
}: {
  data: MarketingWorkspaceData;
  selectedDraftId: string;
  onSelectDraft: (id: string) => void;
  accent: AccentToken;
}) {
  const activeDraft =
    data.contentDrafts.find((d) => d.id === selectedDraftId) ??
    data.contentDrafts[0];

  return (
    <>
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {data.brandPillars.map((p, idx) => {
          const score = MARKETING_IMPACT_SCORES[idx] ?? 90;
          return (
            <SpotlightCard
              key={p.pillar}
              spotColor={accent.glow.replace('0.36', '0.22')}
              className="how-cube-box rounded-2xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-[19px] font-bold text-white">
                    {p.pillar}
                  </h3>
                  <span
                    className="font-mono text-[12px] font-bold"
                    style={{ color: accent.hex }}
                  >
                    {score}%
                  </span>
                </div>
                <p className="font-body text-[14.5px] text-chalk-200 leading-relaxed line-clamp-2">
                  {p.positioning}
                </p>
              </div>
              <AnimatedBar
                percent={score}
                color={accent.hex}
                glow={accent.glow}
                heightClass="h-2"
              />
            </SpotlightCard>
          );
        })}
      </section>

      <SpotlightCard
        as="section"
        tilt={false}
        spotColor={accent.glow.replace('0.36', '0.18')}
        className="how-cube-box rounded-2xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-[22px] font-bold text-white">
            Copy Draft Studio
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.contentDrafts.map((draft) => (
              <button
                key={draft.id}
                type="button"
                onClick={() => onSelectDraft(draft.id)}
                className={`px-3.5 py-1.5 rounded-xl text-[12.5px] font-mono font-semibold border transition-colors cursor-pointer ${activeDraft.id === draft.id
                  ? accent.pillClass
                  : 'bg-white/[0.03] border-white/[0.09] text-chalk-300 hover:text-white'
                  }`}
              >
                {draft.channel}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-[#08080c] border border-white/[0.09] space-y-2.5">
          <div
            className={`flex items-center justify-between font-mono text-[11px] font-semibold uppercase ${accent.textClass}`}
          >
            <span>{activeDraft.channel}</span>
            <span>Tone: {activeDraft.tone}</span>
          </div>
          <h4 className="font-display text-[20px] font-bold text-white">
            {activeDraft.title}
          </h4>
          <p className="font-body text-[16px] text-chalk-100 leading-relaxed italic">
            “{activeDraft.excerpt}”
          </p>
        </div>
      </SpotlightCard>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.campaignPlan.map((row) => (
          <SpotlightCard
            key={row.phase}
            spotColor={accent.glow.replace('0.36', '0.18')}
            className="how-cube-box rounded-2xl p-5 space-y-2 flex flex-col justify-between"
          >
            <div>
              <span
                className={`font-mono text-[11px] font-semibold ${accent.textClass}`}
              >
                {row.phase} · {row.window}
              </span>
              <h4 className="font-display text-[17px] font-bold text-white mt-1">
                {row.primaryChannel}
              </h4>
            </div>
            <span className="inline-block w-fit font-mono text-[11.5px] text-chalk-100 bg-white/[0.05] px-3 py-1 rounded-lg border border-white/[0.1]">
              {row.deliverable}
            </span>
          </SpotlightCard>
        ))}
      </section>
    </>
  );
}

function FinanceModules({
  data,
  accent,
}: {
  data: FinanceWorkspaceData;
  accent: AccentToken;
}) {
  const arrRef = useRef<HTMLDivElement | null>(null);
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [arrInView, setArrInView] = useState(
    reduced || typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (arrInView) return;
    const node = arrRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setArrInView(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [arrInView]);

  return (
    <>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {data.financialEstimates.map((est) => (
          <SpotlightCard
            key={est.label}
            spotColor={accent.glow.replace('0.36', '0.24')}
            className="how-cube-box rounded-2xl p-5 sm:p-6 space-y-1.5"
          >
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-chalk-400">
              {est.label}
            </div>
            <AnimatedMetric
              value={est.value}
              className={`font-display text-[28px] sm:text-[34px] font-extrabold block ${accent.textClass}`}
            />
            <div className="font-body text-[13.5px] text-chalk-200 line-clamp-1">
              {est.note}
            </div>
          </SpotlightCard>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SpotlightCard
          as="section"
          tilt={false}
          spotColor={accent.glow.replace('0.36', '0.18')}
          className="lg:col-span-6 how-cube-box rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <h3 className="font-display text-[22px] font-bold text-white">
            Monthly Budget Allocation
          </h3>
          <div className="space-y-4">
            {data.budgetPlanning.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-body font-semibold text-white">
                    {item.category}
                  </span>
                  <span
                    className={`font-mono text-[13px] font-semibold ${accent.textClass}`}
                  >
                    {item.monthlyAllocation} ({item.sharePercent}%)
                  </span>
                </div>
                <AnimatedBar
                  percent={item.sharePercent}
                  color="#34D399"
                  glow="rgba(52, 211, 153, 0.36)"
                  heightClass="h-2.5"
                />
                <p className="font-body text-[13px] text-chalk-300">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="section"
          tilt={false}
          spotColor={accent.glow.replace('0.36', '0.18')}
          className="lg:col-span-6 how-cube-box rounded-2xl p-6 sm:p-7 space-y-5"
        >
          <h3 className="font-display text-[22px] font-bold text-white">
            4-Quarter ARR Trajectory
          </h3>
          <div
            ref={arrRef}
            className="grid grid-cols-4 gap-3 items-end h-48 pt-4 px-2 border-b border-white/[0.1]"
          >
            {data.revenueProjections.map((q) => (
              <div
                key={q.quarter}
                className="flex flex-col items-center justify-end h-full space-y-2"
              >
                <AnimatedMetric
                  value={q.projectedArr}
                  className="font-mono text-[12px] font-bold text-emerald-300"
                />
                <div
                  className="w-full max-w-[52px] rounded-t-lg bg-gradient-to-t from-emerald-600/55 to-emerald-300/95 border-t border-emerald-200 bar-shimmer"
                  style={{
                    height: arrInView ? `${q.barHeight}%` : '4%',
                    transition: reduced
                      ? 'none'
                      : 'height 1s cubic-bezier(0.22, 1, 0.36, 1)',
                    boxShadow: '0 0 18px rgba(52, 211, 153, 0.25)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-3 text-center font-mono text-[11.5px] text-chalk-300">
            {data.revenueProjections.map((q) => (
              <div key={q.quarter}>
                <div className="text-white font-semibold">{q.quarter}</div>
                <div>{q.netRunwayMonths}m runway</div>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>
    </>
  );
}

const HR_READINESS_SCORES = [85, 70, 60];

function HRModules({
  data,
  selectedJdId,
  onSelectJd,
  accent,
}: {
  data: HRWorkspaceData;
  selectedJdId: string;
  onSelectJd: (id: string) => void;
  accent: AccentToken;
}) {
  const activeJd =
    data.jobDescriptions.find((j) => j.id === selectedJdId) ??
    data.jobDescriptions[0];

  return (
    <>
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {data.hiringPlans.map((plan, idx) => {
          const readiness = HR_READINESS_SCORES[idx] ?? 75;
          return (
            <SpotlightCard
              key={plan.roleTitle}
              spotColor={accent.glow.replace('0.36', '0.22')}
              className="how-cube-box rounded-2xl p-6 flex items-center justify-between gap-4"
            >
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border font-mono text-[10.5px] font-semibold uppercase ${accent.pillClass}`}
                  >
                    {plan.priority}
                  </span>
                  <span className="font-mono text-[11.5px] text-chalk-300">
                    {plan.targetQuarter}
                  </span>
                </div>
                <h3 className="font-display text-[18px] font-bold text-white leading-snug">
                  {plan.roleTitle}
                </h3>
                <div className="font-mono text-[12.5px] font-semibold text-amber-bright">
                  {plan.compensationBand}
                </div>
              </div>

              <RadialGauge
                percent={readiness}
                size={76}
                strokeWidth={7}
                color={accent.hex}
                glow={accent.glow}
                sublabel="FIT"
              />
            </SpotlightCard>
          );
        })}
      </section>

      <SpotlightCard
        as="section"
        tilt={false}
        spotColor={accent.glow.replace('0.36', '0.18')}
        className="how-cube-box rounded-2xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-[22px] font-bold text-white">
            Role Scorecard
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.jobDescriptions.map((jd) => (
              <button
                key={jd.id}
                type="button"
                onClick={() => onSelectJd(jd.id)}
                className={`px-3.5 py-1.5 rounded-xl font-mono text-[12px] font-semibold border transition-colors cursor-pointer ${activeJd.id === jd.id
                  ? accent.pillClass
                  : 'bg-white/[0.03] border-white/[0.09] text-chalk-300 hover:text-white'
                  }`}
              >
                {jd.title}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-xl bg-[#08080c] border border-white/[0.09] space-y-3">
          <div
            className={`font-mono text-[11px] font-semibold uppercase ${accent.textClass}`}
          >
            {activeJd.location}
          </div>
          <h4 className="font-display text-[20px] font-bold text-white">
            {activeJd.title}
          </h4>
          <p className="font-body text-[15px] text-chalk-100 leading-relaxed">
            {activeJd.mission}
          </p>
          <ul className="space-y-2 pt-2">
            {activeJd.outcomes.map((o, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 font-body text-[14.5px] text-chalk-100"
              >
                <ArrowRight className="w-4 h-4 text-amber-bright shrink-0 mt-1" />
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </div>
      </SpotlightCard>
    </>
  );
}

function OperationsModules({
  data,
  accent,
}: {
  data: OperationsWorkspaceData;
  accent: AccentToken;
}) {
  return (
    <>
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {data.currentOperations.map((op) => (
          <SpotlightCard
            key={op.workstream}
            spotColor={accent.glow.replace('0.36', '0.22')}
            className="how-cube-box rounded-2xl p-6 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 font-mono text-[11.5px] font-semibold">
              <span className="text-chalk-400">{op.cadence}</span>
              <span
                className={`inline-flex items-center gap-1.5 ${op.health === 'On Track'
                  ? 'text-emerald-300'
                  : 'text-amber-bright'
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full animate-pulse ${op.health === 'On Track'
                    ? 'bg-emerald-400'
                    : 'bg-amber-bright'
                    }`}
                />
                <span>{op.health}</span>
              </span>
            </div>
            <h3 className="font-display text-[19px] font-bold text-white">
              {op.workstream}
            </h3>
            <div className={`font-mono text-[12px] ${accent.textClass}`}>
              Owner: {op.ownerAgent}
            </div>
          </SpotlightCard>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SpotlightCard
          as="section"
          tilt={false}
          spotColor={accent.glow.replace('0.36', '0.18')}
          className="lg:col-span-6 how-cube-box rounded-2xl p-6 sm:p-7 space-y-4"
        >
          <h3 className="font-display text-[22px] font-bold text-white">
            Workflow Progress
          </h3>
          <div className="space-y-4">
            {data.workflowProgress.map((wf) => (
              <div key={wf.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="font-body font-semibold text-white">
                    {wf.label}
                  </span>
                  <span className={`font-mono font-bold ${accent.textClass}`}>
                    {wf.percent}%
                  </span>
                </div>
                <AnimatedBar
                  percent={wf.percent}
                  color={accent.hex}
                  glow={accent.glow}
                  heightClass="h-2.5"
                />
                <p className="font-body text-[13px] text-chalk-300">
                  {wf.detail}
                </p>
              </div>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard
          as="section"
          tilt={false}
          spotColor={accent.glow.replace('0.36', '0.18')}
          className="lg:col-span-6 how-cube-box rounded-2xl p-6 sm:p-7 space-y-4"
        >
          <h3 className="font-display text-[22px] font-bold text-white">
            Upcoming Milestones
          </h3>
          <div className="space-y-3">
            {data.taskSchedules.map((sch) => (
              <div
                key={sch.window}
                className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.09] space-y-1"
              >
                <div className="flex items-center justify-between font-mono text-[11.5px] font-semibold">
                  <span className="text-amber-bright">{sch.window}</span>
                  <span className="text-chalk-200">{sch.state}</span>
                </div>
                <div className="font-display text-[15.5px] font-bold text-white">
                  {sch.milestone}
                </div>
                <div className="font-mono text-[11.5px] text-chalk-400">
                  {sch.assignedRole}
                </div>
              </div>
            ))}
          </div>
        </SpotlightCard>
      </div>
    </>
  );
}
