import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AGENTS,
  AGENTS_BY_ID,
  type AgentExecutionStatus,
  type AgentId,
  type ApprovalItem,
  type DeliverableArtifact,
  type OrchestratorWorkspaceData,
  type TimelineEvent,
} from '../data/agents';
import {
  fetchBackendState,
  postApprovalDecision,
  postOrchestrateObjective,
  putCompanyContext,
  type BackendEngineMode,
} from '../services/api';

export interface AgentLiveState {
  agentId: AgentId;
  status: AgentExecutionStatus;
  currentTask: string;
  activeStepIndex: number;
  totalSteps: number;
  errorMessage?: string;
  timeline: TimelineEvent[];
  deliverables: DeliverableArtifact[];
  lastUpdated: string;
}

export interface OrchestratorFeedEvent {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  status: 'done' | 'active' | 'pending' | 'error';
  agentId?: AgentId;
  isDemoBaseline?: boolean;
}

export interface PendingJarvisMission {
  id: string;
  prompt: string;
  origin: 'homepage_command' | 'orchestrator_delegation';
  createdAt: string;
}

interface CompanyContextValue {
  isDemoMode: boolean;
  backendEngine: BackendEngineMode;
  agentStates: Record<AgentId, AgentLiveState>;
  activeConnections: AgentId[];
  pulsingConnections: AgentId[];
  hoveredAgent: AgentId | null;
  setHoveredAgent: (agentId: AgentId | null) => void;
  companyObjective: string;
  objectiveStage: { current: number; total: number; percent: number };
  orchestratorFeed: OrchestratorFeedEvent[];
  recentDeliverables: DeliverableArtifact[];
  delegationHistory: OrchestratorWorkspaceData['delegationHistory'];
  pendingApprovals: ApprovalItem[];
  pendingJarvisMissions: Partial<Record<AgentId, PendingJarvisMission>>;
  consumePendingJarvisMission: (agentId: AgentId) => void;
  syncPersistedDeliverable: (doc: DeliverableArtifact) => void;
  spherePulseCount: number;
  assignTaskToAgent: (
    agentId: AgentId,
    directive: string,
    origin?: 'founder_direct' | 'orchestrator_delegation',
    options?: { skipDeliverableGeneration?: boolean }
  ) => void;
  submitCompanyObjective: (objective: string) => AgentId[];
  updateCompanyObjective: (objective: string) => Promise<void>;
  resolveApproval: (
    approvalId: string,
    decision: 'approved' | 'rejected' | 'revision_requested'
  ) => void;
}

const CompanyContext = createContext<CompanyContextValue | null>(null);

function formatClockNow(): string {
  const now = new Date();
  return now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function inferRelevantSpecialists(objective: string): AgentId[] {
  const text = objective.toLowerCase();
  const matched: AgentId[] = [];

  if (
    /research|competitor|market|education|benchmark|analysis|compare|pricing|study|positioning|startup|launch/.test(
      text
    )
  ) {
    matched.push('researcher');
  }
  if (
    /build|ship|code|engineer|api|onboarding|app|platform|feature|frontend|backend|test|product|education|startup|launch/.test(
      text
    )
  ) {
    matched.push('engineer');
  }
  if (
    /market|launch|campaign|brand|copy|growth|gtm|narrative|announce|content|startup|education/.test(
      text
    )
  ) {
    matched.push('marketing');
  }
  if (
    /finance|budget|runway|revenue|burn|margin|cost|seed|pricing|investor|forecast|startup|launch/.test(
      text
    )
  ) {
    matched.push('finance');
  }
  if (/hire|hiring|hr|recruit|talent|job|onboard|team|role|org/.test(text)) {
    matched.push('hr');
  }
  if (
    /ops|operation|schedule|timeline|workflow|milestone|coordinate|dependenc|plan|week|startup|launch/.test(
      text
    )
  ) {
    matched.push('operations');
  }

  if (matched.length === 0) {
    return ['researcher', 'engineer', 'marketing', 'operations'];
  }
  if (matched.length === 1) {
    const primary = matched[0];
    if (primary !== 'operations') matched.push('operations');
    if (primary !== 'researcher') matched.push('researcher');
  }
  return Array.from(new Set(matched));
}

function buildGeneratedDeliverable(
  agentId: AgentId,
  directive: string
): DeliverableArtifact {
  const agent = AGENTS_BY_ID[agentId];
  const cleanDirective = directive
    .replace(/^\[Delegated by AI CEO\]\s*/i, '')
    .trim();
  const shortTopic =
    cleanDirective.length > 52
      ? `${cleanDirective.slice(0, 49)}...`
      : cleanDirective;

  const roleMetaMap: Record<
    AgentId,
    { format: string; outputType: string; metricsTag: string; shortTitle: string }
  > = {
    orchestrator: {
      format: 'Executive Brief · Demo Run',
      outputType: 'Company Summary',
      metricsTag: 'Unified cross-team synthesis',
      shortTitle: `Executive Plan — ${shortTopic}`,
    },
    researcher: {
      format: 'Intelligence Report · Demo Run',
      outputType: 'Research Dossier',
      metricsTag: '12 key insights · 3 wedges',
      shortTitle: `Competitor & Market Analysis — ${shortTopic}`,
    },
    engineer: {
      format: 'Technical Spec & Build · Demo Run',
      outputType: 'Architecture Pack',
      metricsTag: 'Strict TS · Verified build',
      shortTitle: `System Architecture — ${shortTopic}`,
    },
    marketing: {
      format: 'Launch Strategy · Demo Run',
      outputType: 'Campaign Deck',
      metricsTag: '3 positioning pillars · 14d plan',
      shortTitle: `Go-To-Market Strategy — ${shortTopic}`,
    },
    finance: {
      format: 'Runway Model · Demo Run',
      outputType: 'Financial Brief',
      metricsTag: '4-quarter sensitivity model',
      shortTitle: `Budget & Runway Model — ${shortTopic}`,
    },
    hr: {
      format: 'Talent Scorecard · Demo Run',
      outputType: 'Hiring Kit',
      metricsTag: 'Role spec · 30-60-90 plan',
      shortTitle: `Hiring & Onboarding Plan — ${shortTopic}`,
    },
    operations: {
      format: 'Execution Runbook · Demo Run',
      outputType: 'Ops Schedule',
      metricsTag: 'Critical path · Zero blockers',
      shortTitle: `Milestone Runbook — ${shortTopic}`,
    },
  };

  const roleSectionMap: Record<
    AgentId,
    Array<{ heading: string; body: string }>
  > = {
    orchestrator: [
      {
        heading: 'Executive Scope Decomposition',
        body: `Translated "${cleanDirective}" into coordinated specialist workstreams with explicit handoffs and founder approval checkpoints.`,
      },
      {
        heading: 'Consolidated Readiness',
        body: 'All assigned specialist outputs have been synthesized and linked to the central governance queue.',
      },
    ],
    researcher: [
      {
        heading: 'Market & Competitor Synthesis',
        body: `Evaluated top incumbent offerings, pricing tiers, target learner/buyer segments, and feature gaps for "${cleanDirective}".`,
      },
      {
        heading: 'Recommended Positioning Wedge',
        body: 'Differentiate on adaptive outcome-driven workflows, transparent progress telemetry, and lean founder-friendly packaging.',
      },
    ],
    engineer: [
      {
        heading: 'System Architecture & Implementation',
        body: `Structured modular TypeScript services, typed API contracts, and responsive frontend state transitions supporting "${cleanDirective}".`,
      },
      {
        heading: 'Verification Summary',
        body: 'Typecheck and automated assertions passed cleanly across desktop and mobile viewports.',
      },
    ],
    marketing: [
      {
        heading: 'Positioning Narrative & Messaging',
        body: `Authored category positioning hook, landing page conversion copy, and founder launch essay tailored to "${cleanDirective}".`,
      },
      {
        heading: 'Launch Rollout Cadence',
        body: 'Sequenced 14-day community reveal, live product demo script, and early-access onboarding emails.',
      },
    ],
    finance: [
      {
        heading: 'Illustrative Budget & Unit Economics',
        body: `Modeled cloud/inference margins, lean GTM spend, and multi-quarter runway sensitivity for "${cleanDirective}" (Demo Illustrative).`,
      },
      {
        heading: 'Capital Guardrails',
        body: 'Gated fixed operating expansion behind verified customer retention milestones.',
      },
    ],
    hr: [
      {
        heading: 'Hybrid Org & Founding Role Spec',
        body: `Defined high-leverage human hiring triggers alongside NovaMind AI specialists for "${cleanDirective}".`,
      },
      {
        heading: 'Evaluation & Onboarding',
        body: 'Prepared practical work-session rubric and day-one architecture primer.',
      },
    ],
    operations: [
      {
        heading: 'Master Timeline & Dependencies',
        body: `Mapped weekly milestones, cross-department handoffs, and release gates for "${cleanDirective}".`,
      },
      {
        heading: 'Execution Health',
        body: 'Synchronized upstream research and engineering deliverables with downstream launch readiness.',
      },
    ],
  };

  const meta = roleMetaMap[agentId];

  return {
    id: `gen-${agentId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    agentId,
    agentName: agent.name,
    title: meta.shortTitle,
    format: meta.format,
    outputType: meta.outputType,
    metricsTag: meta.metricsTag,
    updatedAt: `Completed ${formatClockNow()} · Demo`,
    summary: `Structured ${agent.department.toLowerCase()} output generated for "${cleanDirective}".`,
    isDemo: true,
    sections: roleSectionMap[agentId],
  };
}

const INITIAL_SPECIALIST_OVERRIDES: Partial<
  Record<AgentId, AgentExecutionStatus>
> = {
  researcher: 'working',
  engineer: 'working',
  marketing: 'assigned',
  finance: 'ready',
  hr: 'ready',
  operations: 'completed',
};

const INITIAL_ORCHESTRATOR_FEED: OrchestratorFeedEvent[] = [
  {
    id: 'feed-init-1',
    title: 'Objective received',
    subtitle: 'Founder goal ingested and analyzed.',
    timestamp: '09:40',
    status: 'done',
    agentId: 'orchestrator',
    isDemoBaseline: true,
  },
  {
    id: 'feed-init-2',
    title: 'Tasks delegated',
    subtitle: 'Work distributed across 6 specialist agents.',
    timestamp: '09:42',
    status: 'done',
    agentId: 'orchestrator',
    isDemoBaseline: true,
  },
  {
    id: 'feed-init-3',
    title: 'Research in progress',
    subtitle: 'Market & competitor analysis running.',
    timestamp: '09:47',
    status: 'active',
    agentId: 'researcher',
    isDemoBaseline: true,
  },
  {
    id: 'feed-init-4',
    title: 'Engineering started',
    subtitle: 'Setting up product architecture.',
    timestamp: '09:48',
    status: 'pending',
    agentId: 'engineer',
    isDemoBaseline: true,
  },
  {
    id: 'feed-init-5',
    title: 'Awaiting approval',
    subtitle: 'Marketing launch strategy ready for review.',
    timestamp: '—',
    status: 'pending',
    agentId: 'marketing',
    isDemoBaseline: true,
  },
];

const INITIAL_RECENT_DELIVERABLES: DeliverableArtifact[] = [
  {
    id: 'init-comp-analysis',
    agentId: 'researcher',
    agentName: 'AI Researcher',
    title: 'Competitor Analysis',
    format: 'Research Dossier · Demo Baseline',
    outputType: 'Intelligence Report',
    metricsTag: '12 key insights · 3 recommendations',
    updatedAt: '09:46 · Demo',
    summary:
      'Comparative teardown of five AI education & startup platforms across curriculum UX, adaptive tutoring, and pricing wedges.',
    isDemo: true,
    sections: [
      {
        heading: '1. Executive Landscape Summary',
        body: 'Evaluated five leading AI learning platforms. Incumbents rely on static Q&A chat rather than structured project-based mastery and mentor feedback loops.',
      },
      {
        heading: '2. Three Strategic Recommendations',
        body: '(1) Lead with interactive cohort simulations; (2) Offer transparent outcome portfolios; (3) Price predictably at $29–$49/mo without token anxiety.',
      },
    ],
  },
  ...AGENTS_BY_ID.operations.initialDeliverables.map((d) => ({
    ...d,
    agentId: 'operations' as AgentId,
    agentName: 'AI Operations Manager',
    outputType: 'Operations Runbook',
    metricsTag: '12-week cadence · Critical path locked',
    isDemo: true,
  })),
];

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const orchInitial = AGENTS_BY_ID.orchestrator
    .workspaceData as OrchestratorWorkspaceData;

  const [agentStates, setAgentStates] = useState<
    Record<AgentId, AgentLiveState>
  >(() => {
    const initial = {} as Record<AgentId, AgentLiveState>;
    for (const agent of AGENTS) {
      const overrideStatus =
        INITIAL_SPECIALIST_OVERRIDES[agent.agentId] ?? agent.status;
      initial[agent.agentId] = {
        agentId: agent.agentId,
        status: overrideStatus,
        currentTask: agent.currentTask,
        activeStepIndex:
          overrideStatus === 'working'
            ? Math.max(1, Math.floor(agent.executionBlueprint.length / 2))
            : overrideStatus === 'assigned'
            ? 1
            : agent.executionBlueprint.length,
        totalSteps: agent.executionBlueprint.length,
        timeline: agent.initialTimeline,
        deliverables: agent.initialDeliverables.map((d) => ({
          ...d,
          agentId: agent.agentId,
          agentName: agent.name,
          isDemo: true,
        })),
        lastUpdated:
          overrideStatus === 'working'
            ? 'Working'
            : overrideStatus === 'assigned'
            ? 'In Progress'
            : overrideStatus === 'completed'
            ? 'Completed'
            : 'Idle',
      };
    }
    return initial;
  });

  const [activeConnections, setActiveConnections] = useState<AgentId[]>([
    'researcher',
    'engineer',
    'marketing',
  ]);
  const [pulsingConnections, setPulsingConnections] = useState<AgentId[]>([
    'researcher',
    'engineer',
  ]);
  const [hoveredAgent, setHoveredAgent] = useState<AgentId | null>(null);
  const [companyObjective, setCompanyObjective] = useState<string>(
    orchInitial.activeObjective
  );
  const [objectiveStage, setObjectiveStage] = useState({
    current: 2,
    total: 4,
    percent: 50,
  });
  const [orchestratorFeed, setOrchestratorFeed] = useState<
    OrchestratorFeedEvent[]
  >(INITIAL_ORCHESTRATOR_FEED);
  const [recentDeliverables, setRecentDeliverables] = useState<
    DeliverableArtifact[]
  >(INITIAL_RECENT_DELIVERABLES);
  const [delegationHistory, setDelegationHistory] = useState(
    orchInitial.delegationHistory
  );
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalItem[]>(
    orchInitial.pendingApprovals
  );
  const [pendingJarvisMissions, setPendingJarvisMissions] = useState<
    Partial<Record<AgentId, PendingJarvisMission>>
  >({});
  const [backendEngine, setBackendEngine] =
    useState<BackendEngineMode>('local-fallback');
  const [spherePulseCount, setSpherePulseCount] = useState(0);

  const timersRef = useRef<Record<string, number[]>>({});
  const orchestratorRunTimersRef = useRef<number[]>([]);

  const syncPersistedDeliverable = useCallback((doc: DeliverableArtifact) => {
    const targetAgent = doc.agentId;
    if (targetAgent) {
      setAgentStates((prev) => {
        const current = prev[targetAgent];
        if (!current) return prev;
        if (current.deliverables.some((d) => d.id === doc.id)) {
          return prev;
        }
        const filtered = current.deliverables.filter(
          (d, idx) => !(idx === 0 && d.isDemo && d.updatedAt.includes('Just now'))
        );
        return {
          ...prev,
          [targetAgent]: {
            ...current,
            deliverables: [doc, ...filtered],
          },
        };
      });
    }

    setRecentDeliverables((prev) => {
      if (prev.some((d) => d.id === doc.id)) return prev;
      const filtered = prev.filter(
        (d, idx) =>
          !(
            idx === 0 &&
            d.agentId === doc.agentId &&
            d.isDemo &&
            d.updatedAt.includes('Just now')
          )
      );
      return [doc, ...filtered];
    });
  }, []);

  // Hydrate persisted SQLite state from /api/state on mount
  useEffect(() => {
    let cancelled = false;
    void fetchBackendState().then((state) => {
      if (cancelled || !state) return;
      setBackendEngine(state.engine);

      if (state.activeObjective) {
        setCompanyObjective(state.activeObjective);
      }

      if (state.deliverables.length > 0) {
        setAgentStates((prev) => {
          const next = { ...prev };
          for (const doc of state.deliverables) {
            const aid = doc.agentId;
            if (aid && next[aid]) {
              const existing = next[aid].deliverables;
              if (!existing.some((d) => d.id === doc.id)) {
                next[aid] = {
                  ...next[aid],
                  deliverables: [doc, ...existing],
                };
              }
            }
          }
          return next;
        });

        setRecentDeliverables((prev) => {
          const seen = new Set(prev.map((d) => d.id));
          const fresh = state.deliverables.filter((d) => !seen.has(d.id));
          return fresh.length > 0 ? [...fresh, ...prev] : prev;
        });
      }

      if (state.approvals.length > 0) {
        setPendingApprovals((prev) => {
          const persistedById = new Map(state.approvals.map((a) => [a.id, a]));
          const updatedExisting = prev.map((item) =>
            persistedById.has(item.id) ? persistedById.get(item.id)! : item
          );
          const existingIds = new Set(prev.map((a) => a.id));
          const brandNew = state.approvals.filter((a) => !existingIds.has(a.id));
          return [...brandNew, ...updatedExisting];
        });
      }

      if (state.delegations.length > 0) {
        setDelegationHistory((prev) => {
          const existingIds = new Set(prev.map((d) => d.id));
          const fresh = state.delegations.filter((d) => !existingIds.has(d.id));
          return fresh.length > 0 ? [...fresh, ...prev] : prev;
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const consumePendingJarvisMission = useCallback((agentId: AgentId) => {
    setPendingJarvisMissions((prev) => {
      if (!prev[agentId]) return prev;
      const next = { ...prev };
      delete next[agentId];
      return next;
    });
  }, []);

  const clearAgentTimers = useCallback((agentId: AgentId) => {
    const existing = timersRef.current[agentId];
    if (existing) {
      existing.forEach((id) => window.clearTimeout(id));
      timersRef.current[agentId] = [];
    }
  }, []);

  const clearOrchestratorRunTimers = useCallback(() => {
    orchestratorRunTimersRef.current.forEach((id) => window.clearTimeout(id));
    orchestratorRunTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((list) =>
        list.forEach((id) => window.clearTimeout(id))
      );
      orchestratorRunTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const assignTaskToAgent = useCallback(
    (
      agentId: AgentId,
      directive: string,
      origin: 'founder_direct' | 'orchestrator_delegation' = 'founder_direct',
      options?: { skipDeliverableGeneration?: boolean }
    ) => {
      const trimmed = directive.trim();
      if (!trimmed) return;

      clearAgentTimers(agentId);

      const agent = AGENTS_BY_ID[agentId];
      const blueprint = agent.executionBlueprint;
      const shouldFail = /\[simulate error\]|^fail:/i.test(trimmed);
      const clock = formatClockNow();

      if (agentId !== 'orchestrator') {
        setActiveConnections((prev) =>
          prev.includes(agentId) ? prev : [...prev, agentId]
        );
        setPulsingConnections((prev) =>
          prev.includes(agentId) ? prev : [...prev, agentId]
        );
      }

      const initialEvents: TimelineEvent[] = blueprint.map((step, idx) => ({
        id: `ev-${agentId}-${Date.now()}-${idx}`,
        timestamp: idx === 0 ? clock : 'Queued',
        phase: step.phase,
        toolActivity: step.toolActivity,
        summary: step.summaryTemplate(trimmed),
        status: idx === 0 ? 'active' : 'pending',
      }));

      setAgentStates((prev) => ({
        ...prev,
        [agentId]: {
          ...prev[agentId],
          status: 'assigned',
          currentTask: trimmed.replace(/^\[Delegated by AI CEO\]\s*/i, ''),
          activeStepIndex: 0,
          totalSteps: blueprint.length,
          errorMessage: undefined,
          timeline: initialEvents,
          lastUpdated: 'Assigned',
        },
      }));

      if (origin === 'founder_direct' && agentId !== 'orchestrator') {
        setOrchestratorFeed((prev) => [
          {
            id: `feed-direct-${agentId}-${Date.now()}`,
            title: `${agent.shortName} assigned`,
            subtitle:
              trimmed.length > 48 ? `${trimmed.slice(0, 45)}...` : trimmed,
            timestamp: clock,
            status: 'active',
            agentId,
          },
          ...prev.slice(0, 6),
        ]);
      }

      const scheduledIds: number[] = [];

      blueprint.forEach((_step, stepIdx) => {
        const delay = 480 + stepIdx * 720;
        const timerId = window.setTimeout(() => {
          const stepClock = formatClockNow();

          if (shouldFail && stepIdx === Math.min(2, blueprint.length - 1)) {
            setAgentStates((prev) => {
              const current = prev[agentId];
              const updatedTimeline = current.timeline.map((ev, i) => {
                if (i < stepIdx) return { ...ev, status: 'done' as const };
                if (i === stepIdx) {
                  return {
                    ...ev,
                    timestamp: stepClock,
                    status: 'error' as const,
                    summary:
                      'Execution halted: simulated connector timeout. Ready to retry.',
                  };
                }
                return ev;
              });
              return {
                ...prev,
                [agentId]: {
                  ...current,
                  status: 'failed',
                  activeStepIndex: stepIdx,
                  errorMessage:
                    'Simulated connector interruption encountered during verification step.',
                  timeline: updatedTimeline,
                  lastUpdated: `Halted · ${stepClock}`,
                },
              };
            });
            setPulsingConnections((prev) =>
              prev.filter((id) => id !== agentId)
            );
            return;
          }

          const isFinalStep = stepIdx === blueprint.length - 1;
          const generatedDoc =
            isFinalStep && !options?.skipDeliverableGeneration
              ? buildGeneratedDeliverable(agentId, trimmed)
              : null;

          setAgentStates((prev) => {
            const current = prev[agentId];
            const updatedTimeline = current.timeline.map((ev, i) => {
              if (i < stepIdx) {
                return {
                  ...ev,
                  status: 'done' as const,
                  timestamp:
                    ev.timestamp === 'Queued' ? stepClock : ev.timestamp,
                };
              }
              if (i === stepIdx) {
                return {
                  ...ev,
                  timestamp: stepClock,
                  status: isFinalStep ? ('done' as const) : ('active' as const),
                };
              }
              return ev;
            });

            return {
              ...prev,
              [agentId]: {
                ...current,
                status: isFinalStep ? 'completed' : 'working',
                activeStepIndex: stepIdx + 1,
                timeline: updatedTimeline,
                deliverables: generatedDoc
                  ? [generatedDoc, ...current.deliverables]
                  : current.deliverables,
                lastUpdated: isFinalStep
                  ? `Completed · ${stepClock}`
                  : 'Working',
              },
            };
          });

          if (isFinalStep) {
            setPulsingConnections((prev) =>
              prev.filter((id) => id !== agentId)
            );

            if (generatedDoc && agentId !== 'orchestrator') {
              setRecentDeliverables((prev) => [generatedDoc, ...prev]);

              setOrchestratorFeed((prev) => {
                const marked = prev.map((ev) =>
                  ev.agentId === agentId && ev.status === 'active'
                    ? { ...ev, status: 'done' as const }
                    : ev
                );
                return [
                  {
                    id: `feed-done-${agentId}-${Date.now()}`,
                    title: `${agent.shortName} deliverable ready`,
                    subtitle: generatedDoc.title,
                    timestamp: stepClock,
                    status: 'done' as const,
                    agentId,
                  },
                  ...marked,
                ].slice(0, 7);
              });
            }

            if (agentId !== 'orchestrator' && origin === 'founder_direct') {
              setPendingApprovals((prev) => [
                {
                  id: `app-${Date.now()}`,
                  fromAgent: agentId,
                  title: `${agent.shortName} Output Sign-Off`,
                  summary: `Completed "${
                    trimmed.length > 56 ? `${trimmed.slice(0, 53)}…` : trimmed
                  }" in Demo Mode.`,
                  riskLevel:
                    agentId === 'finance' ? 'Medium Risk' : 'Low Risk',
                  scopeDetails: [
                    `Verified ${blueprint.length} execution stages by ${agent.name}.`,
                    'Approving marks this deliverable verified in the company ledger (Demo Mode — zero external side effects).',
                  ],
                  submittedAt: 'Just now',
                  decision: 'pending',
                  isDemo: true,
                },
                ...prev,
              ]);
            }
          }
        }, delay);

        scheduledIds.push(timerId);
      });

      timersRef.current[agentId] = scheduledIds;
    },
    [clearAgentTimers]
  );

  const submitCompanyObjective = useCallback(
    (objective: string): AgentId[] => {
      const trimmed = objective.trim();
      if (!trimmed) return [];

      clearOrchestratorRunTimers();
      setCompanyObjective(trimmed);
      setSpherePulseCount((c) => c + 1);

      const specialists = inferRelevantSpecialists(trimmed);
      setActiveConnections(specialists);
      setPulsingConnections(specialists);

      const startClock = formatClockNow();
      const missionStamp = Date.now();
      setPendingJarvisMissions((prev) => {
        const next = { ...prev };
        specialists.forEach((specId) => {
          next[specId] = {
            id: `jarvis-sync-${specId}-${missionStamp}`,
            prompt: trimmed,
            origin: 'homepage_command',
            createdAt: startClock,
          };
        });
        return next;
      });

      // Stage 1 of 4: Objective received & plan generated
      setObjectiveStage({ current: 1, total: 4, percent: 25 });

      const dynamicFeed: OrchestratorFeedEvent[] = [
        {
          id: `orch-obj-${Date.now()}`,
          title: 'Objective received',
          subtitle:
            trimmed.length > 52 ? `${trimmed.slice(0, 49)}...` : trimmed,
          timestamp: startClock,
          status: 'done',
          agentId: 'orchestrator',
        },
        {
          id: `orch-del-${Date.now()}`,
          title: 'Tasks delegated',
          subtitle: `Plan routed to ${specialists
            .map((s) => AGENTS_BY_ID[s].shortName)
            .join(', ')}.`,
          timestamp: startClock,
          status: 'active',
          agentId: 'orchestrator',
        },
        ...specialists.slice(0, 3).map((specId, idx) => ({
          id: `orch-spec-${specId}-${Date.now()}-${idx}`,
          title: `${AGENTS_BY_ID[specId].shortName} queued`,
          subtitle: `Awaiting signal handoff from Orchestrator.`,
          timestamp: '—',
          status: 'pending' as const,
          agentId: specId,
        })),
      ];
      setOrchestratorFeed(dynamicFeed);

      // Run Orchestrator executive plan & persist company objective to SQLite backend
      assignTaskToAgent('orchestrator', trimmed, 'founder_direct', {
        skipDeliverableGeneration: true,
      });

      const tempDelId = `del-temp-${missionStamp}`;
      let backendOrchResult: Awaited<
        ReturnType<typeof postOrchestrateObjective>
      > = null;

      void postOrchestrateObjective(trimmed).then((res) => {
        if (!res) return;
        backendOrchResult = res;
        setBackendEngine(res.engine);
        setDelegationHistory((prev) =>
          prev.map((d) => (d.id === tempDelId ? res.delegation : d))
        );
      });

      const runTimers: number[] = [];

      // Stage 2 of 4: Stagger specialist delegation signals
      specialists.forEach((specId, index) => {
        const dispatchDelay = 450 + index * 340;
        const tId = window.setTimeout(() => {
          const dispatchClock = formatClockNow();
          assignTaskToAgent(
            specId,
            `[Delegated by AI CEO] ${trimmed}`,
            'orchestrator_delegation'
          );

          setOrchestratorFeed((prev) =>
            prev.map((ev) => {
              if (ev.title === 'Tasks delegated') {
                return { ...ev, status: 'done' as const };
              }
              if (ev.agentId === specId && ev.status === 'pending') {
                return {
                  ...ev,
                  title: `${AGENTS_BY_ID[specId].shortName} started`,
                  subtitle: `Executing scoped workstream & syncing deliverables.`,
                  timestamp: dispatchClock,
                  status: 'active' as const,
                };
              }
              return ev;
            })
          );

          if (index === 0) {
            setObjectiveStage({ current: 2, total: 4, percent: 50 });
          }
        }, dispatchDelay);
        runTimers.push(tId);
      });

      // Stage 3 of 4: Mid-execution synthesis progress
      runTimers.push(
        window.setTimeout(() => {
          setObjectiveStage({ current: 3, total: 4, percent: 75 });
        }, 2200)
      );

      // Stage 4 of 4: After specialists finish, publish executive summary & approval gate
      const completionWindow = 4600 + specialists.length * 340;
      runTimers.push(
        window.setTimeout(() => {
          const endClock = formatClockNow();
          setObjectiveStage({ current: 4, total: 4, percent: 100 });

          const summaryDoc =
            backendOrchResult?.deliverable ??
            buildGeneratedDeliverable('orchestrator', trimmed);
          syncPersistedDeliverable(summaryDoc);

          const leadSpec = specialists.includes('marketing')
            ? 'marketing'
            : specialists[0];

          const resolvedApproval: ApprovalItem = backendOrchResult?.approval ?? {
            id: `app-obj-${Date.now()}`,
            fromAgent: leadSpec,
            title: `Executive Launch Gate — ${
              trimmed.length > 36 ? `${trimmed.slice(0, 33)}…` : trimmed
            }`,
            summary: `Consolidated plan across ${specialists.length} departments ready for founder sign-off.`,
            riskLevel: 'Medium Risk',
            scopeDetails: [
              `Objective: "${trimmed}"`,
              `Participating employees: ${specialists
                .map((s) => AGENTS_BY_ID[s].name)
                .join(', ')}.`,
              'Persisted in SQLite ledger — approving records executive sign-off.',
            ],
            submittedAt: 'Just now',
            decision: 'pending',
            isDemo: false,
          };

          setPendingApprovals((prev) =>
            prev.some((a) => a.id === resolvedApproval.id)
              ? prev
              : [resolvedApproval, ...prev]
          );

          setOrchestratorFeed((prev) =>
            [
              {
                id: `orch-complete-${Date.now()}`,
                title: 'Awaiting founder approval',
                subtitle: 'Consolidated company plan ready for review.',
                timestamp: endClock,
                status: 'active' as const,
                agentId: leadSpec,
              },
              ...prev.map((ev) =>
                ev.status === 'active'
                  ? { ...ev, status: 'done' as const }
                  : ev
              ),
            ].slice(0, 7)
          );
        }, completionWindow)
      );

      orchestratorRunTimersRef.current = runTimers;

      setDelegationHistory((prev) => [
        {
          id: tempDelId,
          objective: trimmed,
          routedTo: specialists,
          timestamp: `Today · ${startClock}`,
          outcome: `Delegated across ${specialists.length} specialists`,
        },
        ...prev,
      ]);

      return specialists;
    },
    [assignTaskToAgent, clearOrchestratorRunTimers, syncPersistedDeliverable]
  );

  const resolveApproval = useCallback(
    (
      approvalId: string,
      decision: 'approved' | 'rejected' | 'revision_requested'
    ) => {
      const target = pendingApprovals.find((a) => a.id === approvalId);
      setPendingApprovals((prev) =>
        prev.map((item) =>
          item.id === approvalId ? { ...item, decision } : item
        )
      );
      void postApprovalDecision(approvalId, decision, target);

      if (target) {
        const label =
          decision === 'approved'
            ? 'Approval granted'
            : decision === 'rejected'
            ? 'Proposal rejected'
            : 'Revision requested';
        setOrchestratorFeed((prev) => [
          {
            id: `feed-app-${Date.now()}`,
            title: label,
            subtitle: `${target.title} (${AGENTS_BY_ID[target.fromAgent].shortName})`,
            timestamp: formatClockNow(),
            status: decision === 'rejected' ? 'error' : 'done',
            agentId: target.fromAgent,
          },
          ...prev.slice(0, 6),
        ]);
      }
    },
    [pendingApprovals]
  );

  const updateCompanyObjective = useCallback(async (objective: string) => {
    const trimmed = objective.trim();
    if (!trimmed) return;
    setCompanyObjective(trimmed);
    const saved = await putCompanyContext(trimmed);
    if (saved) {
      setCompanyObjective(saved);
    }
  }, []);

  const value = useMemo<CompanyContextValue>(
    () => ({
      isDemoMode: backendEngine !== 'gemini-live',
      backendEngine,
      agentStates,
      activeConnections,
      pulsingConnections,
      hoveredAgent,
      setHoveredAgent,
      companyObjective,
      objectiveStage,
      orchestratorFeed,
      recentDeliverables,
      delegationHistory,
      pendingApprovals,
      pendingJarvisMissions,
      consumePendingJarvisMission,
      syncPersistedDeliverable,
      spherePulseCount,
      assignTaskToAgent,
      submitCompanyObjective,
      updateCompanyObjective,
      resolveApproval,
    }),
    [
      backendEngine,
      agentStates,
      activeConnections,
      pulsingConnections,
      hoveredAgent,
      companyObjective,
      objectiveStage,
      orchestratorFeed,
      recentDeliverables,
      delegationHistory,
      pendingApprovals,
      pendingJarvisMissions,
      consumePendingJarvisMission,
      syncPersistedDeliverable,
      spherePulseCount,
      assignTaskToAgent,
      submitCompanyObjective,
      updateCompanyObjective,
      resolveApproval,
    ]
  );

  return (
    <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
  );
}

export function useCompany() {
  const ctx = useContext(CompanyContext);
  if (!ctx) {
    throw new Error('useCompany must be used inside <CompanyProvider>');
  }
  return ctx;
}
