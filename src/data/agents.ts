export type AgentId =
  | 'orchestrator'
  | 'researcher'
  | 'engineer'
  | 'marketing'
  | 'finance'
  | 'hr'
  | 'operations';

export type AgentExecutionStatus =
  | 'ready'
  | 'assigned'
  | 'working'
  | 'completed'
  | 'failed';

export interface TimelineEvent {
  id: string;
  timestamp: string;
  phase: string;
  toolActivity: string;
  summary: string;
  status: 'done' | 'active' | 'pending' | 'error';
}

export interface DeliverableArtifact {
  id: string;
  agentId?: AgentId;
  agentName?: string;
  title: string;
  format: string;
  outputType?: string;
  updatedAt: string;
  summary: string;
  metricsTag?: string;
  isDemo?: boolean;
  sections: Array<{ heading: string; body: string }>;
}

export interface ExecutionBlueprintStep {
  phase: string;
  toolActivity: string;
  summaryTemplate: (task: string) => string;
}

export interface ApprovalItem {
  id: string;
  fromAgent: AgentId;
  title: string;
  summary: string;
  riskLevel: 'Low Risk' | 'Medium Risk' | 'High Impact';
  scopeDetails: string[];
  submittedAt: string;
  decision: 'pending' | 'approved' | 'rejected' | 'revision_requested';
  isDemo?: boolean;
}

export interface OrchestratorWorkspaceData {
  kind: 'orchestrator';
  activeObjective: string;
  pendingApprovals: ApprovalItem[];
  delegationHistory: Array<{
    id: string;
    objective: string;
    routedTo: AgentId[];
    timestamp: string;
    outcome: string;
  }>;
  consolidatedReports: Array<{
    id: string;
    title: string;
    scope: string;
    highlights: string[];
  }>;
}

export interface ResearcherWorkspaceData {
  kind: 'researcher';
  sources: Array<{
    id: string;
    domain: string;
    title: string;
    signalType: string;
    relevance: string;
  }>;
  competitorMatrix: Array<{
    competitor: string;
    segment: string;
    pricingModel: string;
    keyGap: string;
  }>;
  keyFindings: string[];
}

export interface EngineerWorkspaceData {
  kind: 'engineer';
  architectureSummary: string;
  codeFiles: Array<{
    filename: string;
    language: string;
    status: string;
    code: string;
  }>;
  testSuites: Array<{
    suite: string;
    passed: number;
    total: number;
    duration: string;
    status: 'passing' | 'running';
  }>;
  buildMetrics: Array<{ label: string; value: string }>;
}

export interface MarketingWorkspaceData {
  kind: 'marketing';
  brandPillars: Array<{ pillar: string; positioning: string }>;
  contentDrafts: Array<{
    id: string;
    channel: string;
    title: string;
    tone: string;
    excerpt: string;
  }>;
  campaignPlan: Array<{
    phase: string;
    window: string;
    primaryChannel: string;
    deliverable: string;
  }>;
}

export interface FinanceWorkspaceData {
  kind: 'finance';
  budgetPlanning: Array<{
    category: string;
    monthlyAllocation: string;
    sharePercent: number;
    note: string;
  }>;
  financialEstimates: Array<{ label: string; value: string; note: string }>;
  expenseAnalysis: Array<{ item: string; cadence: string; amount: string; variance: string }>;
  revenueProjections: Array<{
    quarter: string;
    projectedArr: string;
    operatingBurn: string;
    netRunwayMonths: number;
    barHeight: number;
  }>;
}

export interface HRWorkspaceData {
  kind: 'hr';
  hiringPlans: Array<{
    roleTitle: string;
    priority: string;
    targetQuarter: string;
    compensationBand: string;
  }>;
  jobDescriptions: Array<{
    id: string;
    title: string;
    location: string;
    mission: string;
    outcomes: string[];
  }>;
  recruitmentWorkflow: Array<{
    stage: string;
    criteria: string;
    turnaround: string;
  }>;
  onboardingDocs: Array<{ title: string; audience: string; status: string }>;
}

export interface OperationsWorkspaceData {
  kind: 'operations';
  currentOperations: Array<{
    workstream: string;
    ownerAgent: string;
    cadence: string;
    health: 'On Track' | 'Synchronizing';
  }>;
  taskSchedules: Array<{
    window: string;
    milestone: string;
    assignedRole: string;
    state: string;
  }>;
  dependencies: Array<{
    upstream: string;
    downstream: string;
    artifactHandoff: string;
    status: string;
  }>;
  workflowProgress: Array<{
    label: string;
    percent: number;
    detail: string;
  }>;
}

export type RoleSpecificWorkspaceData =
  | OrchestratorWorkspaceData
  | ResearcherWorkspaceData
  | EngineerWorkspaceData
  | MarketingWorkspaceData
  | FinanceWorkspaceData
  | HRWorkspaceData
  | OperationsWorkspaceData;

export interface AgentConfig {
  agentId: AgentId;
  index: string;
  name: string;
  shortName: string;
  role: string;
  department: string;
  description: string;
  responsibilities: string[];
  visualIdentity: {
    motif: AgentId;
    primaryHex: string;
    secondaryHex: string;
    signatureLabel: string;
  };
  status: AgentExecutionStatus;
  currentTask: string;
  workspaceRoute: `/workspace/${AgentId}`;
  quickPrompts: string[];
  executionBlueprint: ExecutionBlueprintStep[];
  initialDeliverables: DeliverableArtifact[];
  initialTimeline: TimelineEvent[];
  workspaceData: RoleSpecificWorkspaceData;
}

export const AGENTS: AgentConfig[] = [
  {
    agentId: 'orchestrator',
    index: '01',
    name: 'AI CEO / Orchestrator',
    shortName: 'Orchestrator',
    role: 'Central Executive Intelligence & Cross-Team Delegation',
    department: 'Executive Core',
    description:
      'Translates high-level founder objectives into synchronized execution plans, delegates workstreams across all six specialists, and consolidates deliverables for founder approval.',
    responsibilities: [
      'Decomposes founder company objectives into parallel departmental directives',
      'Routes shared strategic context and handoffs across all six specialist agents',
      'Queues high-impact milestones for founder approval and synthesizes executive reports',
    ],
    visualIdentity: {
      motif: 'orchestrator',
      primaryHex: '#E07D38',
      secondaryHex: '#FFF7ED',
      signatureLabel: 'Central Intelligence Core',
    },
    status: 'working',
    currentTask:
      'Coordinating Q2 product launch readiness across Research, Engineering, Marketing, and Finance.',
    workspaceRoute: '/workspace/orchestrator',
    quickPrompts: [
      'Prepare a complete go-to-market launch plan for an AI developer productivity platform.',
      'Validate competitor pricing, build our interactive onboarding flow, and model 18-month runway.',
      'Coordinate hiring plan, operational milestones, and brand positioning for seed launch.',
    ],
    executionBlueprint: [
      {
        phase: 'Objective ingested',
        toolActivity: 'Executive Scope Parser',
        summaryTemplate: (task) => `Parsed founder directive: "${task}"`,
      },
      {
        phase: 'Workstreams decomposed',
        toolActivity: 'Cross-Agent Dependency Planner',
        summaryTemplate: () =>
          'Mapped specialist deliverables and dependency order across active departments.',
      },
      {
        phase: 'Specialists dispatched',
        toolActivity: 'Synaptic Signal Router',
        summaryTemplate: () =>
          'Transmitted scoped assignments and shared context brief to connected AI employees.',
      },
      {
        phase: 'Outputs consolidated',
        toolActivity: 'Executive Synthesis Ledger',
        summaryTemplate: () =>
          'Compiled cross-department status matrix and queued deliverables for founder review.',
      },
    ],
    initialDeliverables: [
      {
        id: 'orch-del-1',
        title: 'Company Launch Master Plan & Delegation Matrix',
        format: 'Executive Brief · v2.4',
        updatedAt: 'Updated 4m ago',
        summary:
          'Unified execution roadmap aligning competitive positioning, onboarding architecture, launch campaign cadence, and seed-stage capital allocation.',
        sections: [
          {
            heading: 'Strategic Objective',
            body: 'Ship a cohesive public beta with verified product onboarding, sharp category positioning, and 18+ months of disciplined operating runway.',
          },
          {
            heading: 'Specialist Routing',
            body: 'AI Researcher owns market wedge verification; AI Engineer ships core onboarding; AI Marketing Manager leads launch narrative; AI Finance Manager locks unit-economics guardrails.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'orch-tl-1',
        timestamp: '09:40',
        phase: 'Objective received',
        toolActivity: 'Founder Command Bus',
        summary: 'Ingested Q2 launch readiness objective from founder workspace.',
        status: 'done',
      },
      {
        id: 'orch-tl-2',
        timestamp: '09:41',
        phase: 'Delegation signals sent',
        toolActivity: 'Synaptic Signal Router',
        summary: 'Routed scoped briefs to Researcher, Engineer, Marketing, and Finance.',
        status: 'done',
      },
      {
        id: 'orch-tl-3',
        timestamp: '09:44',
        phase: 'Awaiting founder review',
        toolActivity: 'Approval Gate',
        summary: '2 specialist deliverables verified and staged for founder sign-off.',
        status: 'active',
      },
    ],
    workspaceData: {
      kind: 'orchestrator',
      activeObjective: 'Launch an AI education platform in 12 weeks.',
      pendingApprovals: [
        {
          id: 'app-1',
          fromAgent: 'marketing',
          title: 'Marketing Launch Strategy',
          summary:
            'Positioning narrative, founder launch sequence, and beta waitlist funnel ready for your review.',
          riskLevel: 'Low Risk',
          scopeDetails: [
            'Publishes public positioning manifesto and 14-day founder launch calendar (Demo simulation only — zero external posts sent).',
            'Aligns hero messaging with AI Researcher competitive wedge findings.',
            'Locks zero-paid-spend organic community launch sequence.',
          ],
          submittedAt: '12m ago',
          decision: 'pending',
          isDemo: true,
        },
        {
          id: 'app-2',
          fromAgent: 'finance',
          title: 'Seed Operating Budget & Margin Guardrails',
          summary:
            'Caps monthly infrastructure & GTM spend within lean baseline to preserve 21-month runway.',
          riskLevel: 'Medium Risk',
          scopeDetails: [
            'Sets illustrative compute & cloud allocation guardrails (Demo simulation — no real banking or financial transfers).',
            'Establishes 85% software gross-margin target across founder plans.',
          ],
          submittedAt: '27m ago',
          decision: 'pending',
          isDemo: true,
        },
      ],
      delegationHistory: [
        {
          id: 'del-h-1',
          objective: 'Map top 5 AI workflow competitors & pricing tiers',
          routedTo: ['researcher', 'finance'],
          timestamp: 'Today · 09:41',
          outcome: 'Comparison matrix & margin benchmark delivered',
        },
        {
          id: 'del-h-2',
          objective: 'Implement zero-friction command onboarding & test suite',
          routedTo: ['engineer', 'operations'],
          timestamp: 'Today · 09:15',
          outcome: 'TypeScript build verified · 28/28 checks passing',
        },
        {
          id: 'del-h-3',
          objective: 'Prepare founding engineer JD & 30-day onboarding handbook',
          routedTo: ['hr', 'operations'],
          timestamp: 'Yesterday · 18:20',
          outcome: 'Role scorecard & onboarding playbook staged',
        },
      ],
      consolidatedReports: [
        {
          id: 'rep-1',
          title: 'Weekly Executive Readiness Synthesis',
          scope: 'All 6 Specialist Departments',
          highlights: [
            'Product positioning validated against 5 incumbent tools with clear pricing differentiation.',
            'Core interactive workspace architecture compiled cleanly with zero runtime regressions.',
            'Illustrative burn rate remains 14% under baseline plan with 21 months projected runway.',
          ],
        },
      ],
    },
  },
  {
    agentId: 'researcher',
    index: '02',
    name: 'AI Researcher',
    shortName: 'Researcher',
    role: 'Market Intelligence, Synthesis & Competitive Discovery',
    department: 'Research',
    description:
      'Investigates markets, synthesizes primary sources, benchmarks competitors, and produces structured intelligence reports that ground company strategy.',
    responsibilities: [
      'Competitor product teardowns, feature matrices, and pricing architecture analysis',
      'Market sizing, buyer persona synthesis, and whitespace opportunity mapping',
      ' Citation-backed strategic memos and category comparison reports',
    ],
    visualIdentity: {
      motif: 'researcher',
      primaryHex: '#E2E8F0',
      secondaryHex: '#E07D38',
      signatureLabel: 'Discovery Particle Field',
    },
    status: 'ready',
    currentTask:
      'Benchmarking top 5 AI startup platforms across pricing models, UX patterns, and underserved founder workflows.',
    workspaceRoute: '/workspace/researcher',
    quickPrompts: [
      'Research the top five competitors in the AI education market and prepare a comparison report.',
      'Analyze pricing models across autonomous coding and workflow platforms for solo founders.',
      'Identify the top three adoption barriers for AI agent platforms in early-stage B2B teams.',
    ],
    executionBlueprint: [
      {
        phase: 'Task received',
        toolActivity: 'Research Brief Parser',
        summaryTemplate: (task) => `Scoped research assignment: "${task}"`,
      },
      {
        phase: 'Research initiated',
        toolActivity: 'Taxonomy & Query Planner',
        summaryTemplate: () =>
          'Constructed evaluation rubric across product capabilities, pricing tiers, and target segments.',
      },
      {
        phase: 'Sources collected',
        toolActivity: 'Source Corpus Collector',
        summaryTemplate: () =>
          'Indexed public product documentation, pricing pages, release changelogs, and user benchmarks.',
      },
      {
        phase: 'Information analyzed',
        toolActivity: 'Comparative Matrix Synthesizer',
        summaryTemplate: () =>
          'Cross-referenced feature gaps, positioning claims, and unit-price elasticity across top players.',
      },
      {
        phase: 'Report generated',
        toolActivity: 'Editorial Dossier Formatter',
        summaryTemplate: () =>
          'Compiled structured comparison report with executive takeaways and strategic wedge recommendations.',
      },
      {
        phase: 'Task completed',
        toolActivity: 'Orchestrator Handoff Bus',
        summaryTemplate: () =>
          'Published research dossier to workspace deliverables and notified AI CEO / Orchestrator.',
      },
    ],
    initialDeliverables: [
      {
        id: 'res-del-1',
        title: 'Autonomous Startup Tooling — Competitive Landscape & Wedge Dossier',
        format: 'Research Report · 6 Sections',
        updatedAt: 'Updated 18m ago',
        summary:
          'Comparative teardown of five leading AI workspace products, highlighting why generic prompt-chat interfaces fail multi-disciplinary startup execution.',
        sections: [
          {
            heading: '1. Executive Takeaway',
            body: 'Incumbent AI workspaces optimize for single-thread chat rather than persistent departmental accountability. Founders abandon tools when outputs lack structured deliverables.',
          },
          {
            heading: '2. High-Conviction Positioning Wedge',
            body: 'Anchor around seven dedicated startup disciplines coordinated by a visible Orchestrator, pairing direct specialist tasking with transparent artifact timelines.',
          },
        ],
      },
      {
        id: 'res-del-2',
        title: 'Founder Willingness-to-Pay & Tier Elasticity Study',
        format: 'Pricing Memo · v1.2',
        updatedAt: 'Yesterday',
        summary:
          'Analysis of seat-based vs. role-based subscription packaging across 18 modern B2B developer and creative-tech tools.',
        sections: [
          {
            heading: 'Packaging Recommendation',
            body: 'Offer predictable founder workspace tiers rather than unpredictable raw token metering during early product discovery.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'res-tl-1',
        timestamp: '09:22',
        phase: 'Task received',
        toolActivity: 'Research Brief Parser',
        summary: 'Accepted competitive teardown brief from AI CEO / Orchestrator.',
        status: 'done',
      },
      {
        id: 'res-tl-2',
        timestamp: '09:25',
        phase: 'Sources collected',
        toolActivity: 'Source Corpus Collector',
        summary: 'Verified 14 public pricing matrices, changelogs, and positioning tear-sheets.',
        status: 'done',
      },
      {
        id: 'res-tl-3',
        timestamp: '09:31',
        phase: 'Report generated',
        toolActivity: 'Editorial Dossier Formatter',
        summary: 'Published Competitive Landscape & Wedge Dossier v1.4.',
        status: 'done',
      },
    ],
    workspaceData: {
      kind: 'researcher',
      sources: [
        {
          id: 'src-1',
          domain: 'Public Pricing & Packaging Docs',
          title: '2026 AI Workspace & Agent Platform Tier Benchmarks (14 Vendors)',
          signalType: 'Primary Benchmark',
          relevance: 'High · 96%',
        },
        {
          id: 'src-2',
          domain: 'Product Release Changelogs',
          title: 'Multi-Agent Handoff & Artifact Persistence Patterns in Modern IDEs',
          signalType: 'UX Architecture',
          relevance: 'High · 93%',
        },
        {
          id: 'src-3',
          domain: 'Founder Interview Synthesis',
          title: 'Solo & Seed Founder Operational Bottlenecks Across GTM and Ops',
          signalType: 'Buyer Intent',
          relevance: 'High · 91%',
        },
        {
          id: 'src-4',
          domain: 'Category Market Filings',
          title: 'Vertical AI Software vs. Horizontal Copilot Retention Cohorts',
          signalType: 'Market Structure',
          relevance: 'Medium · 84%',
        },
      ],
      competitorMatrix: [
        {
          competitor: 'Generic Chat Copilots',
          segment: 'Individual Knowledge Work',
          pricingModel: '$20–$30 / seat / mo',
          keyGap: 'Ephemeral threads; zero cross-department orchestration or role workspaces.',
        },
        {
          competitor: 'Workflow Node Builders',
          segment: 'RevOps & Automation Engineers',
          pricingModel: '$99–$499 / usage tier',
          keyGap: 'Brittle node wiring; steep setup friction before founders get first output.',
        },
        {
          competitor: 'Single-Role Code Agents',
          segment: 'Software Teams Only',
          pricingModel: '$40–$200 / developer',
          keyGap: 'Strong code output, but blind to market research, finance, HR, and GTM.',
        },
        {
          competitor: 'Legacy Agency Retainers',
          segment: 'Funded Startups',
          pricingModel: '$12k–$35k / month',
          keyGap: 'Slow weekly turnaround cycles and fragmented external communication.',
        },
      ],
      keyFindings: [
        'Founders retain multi-agent platforms 2.4x longer when every specialist produces inspectable documents, code, or budgets rather than unstructured chat paragraphs.',
        'Transparent execution timelines (task steps + tool activity) build stronger executive trust than black-box autonomous runs.',
        'Bundling Research + Engineering + Marketing + Finance under one Orchestrator addresses the top 4 pre-seed execution bottlenecks simultaneously.',
      ],
    },
  },
  {
    agentId: 'engineer',
    index: '03',
    name: 'AI Engineer',
    shortName: 'Engineer',
    role: 'System Architecture, Production Code & Automated Verification',
    department: 'Engineering',
    description:
      'Designs resilient system architecture, writes clean TypeScript and backend implementations, runs automated test suites, and ships verified builds.',
    responsibilities: [
      'Full-stack TypeScript, React, API schema, and database implementation',
      'Automated unit, integration, and build-pipeline verification',
      'Performance profiling, accessibility compliance, and clean code delivery',
    ],
    visualIdentity: {
      motif: 'engineer',
      primaryHex: '#F29C50',
      secondaryHex: '#CBD5E1',
      signatureLabel: 'Axonometric Code Lattice',
    },
    status: 'working',
    currentTask:
      'Implementing real-time task dispatch pipeline and typed deliverable state across workspace modules.',
    workspaceRoute: '/workspace/engineer',
    quickPrompts: [
      'Design and implement a typed webhook event queue with retry backoff in TypeScript.',
      'Build a responsive customer onboarding flow with validation and keyboard shortcuts.',
      'Audit bundle performance and add unit tests for the workspace state reducer.',
    ],
    executionBlueprint: [
      {
        phase: 'Specification parsed',
        toolActivity: 'Architecture Planner',
        summaryTemplate: (task) => `Locked technical specification and interfaces for: "${task}"`,
      },
      {
        phase: 'Modules implemented',
        toolActivity: 'TypeScript Code Synthesizer',
        summaryTemplate: () =>
          'Authored strictly typed implementation modules with zero implicit any types.',
      },
      {
        phase: 'Test suite executed',
        toolActivity: 'Vitest & Typecheck Runner',
        summaryTemplate: () =>
          'Executed static type analysis and unit assertions across edge cases.',
      },
      {
        phase: 'Build verified',
        toolActivity: 'Production Bundler Check',
        summaryTemplate: () =>
          'Verified clean production bundle compilation and published technical deliverable.',
      },
    ],
    initialDeliverables: [
      {
        id: 'eng-del-1',
        title: 'Typed Agent Task Dispatch & Telemetry Engine',
        format: 'TypeScript Module · Verified Build',
        updatedAt: 'Updated 9m ago',
        summary:
          'Deterministic state machine handling direct founder tasking, Orchestrator fan-out routing, and structured deliverable persistence.',
        sections: [
          {
            heading: 'Architecture Contract',
            body: 'Uses immutable reducer transitions keyed by AgentId with zero shared mutable globals and strict compile-time exhaustiveness checks.',
          },
          {
            heading: 'Verification Summary',
            body: 'tsc --noEmit exited 0; 28 unit & integration checks passing in 410ms.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'eng-tl-1',
        timestamp: '09:15',
        phase: 'Specification parsed',
        toolActivity: 'Architecture Planner',
        summary: 'Defined typed interfaces for 7 department workspaces and task events.',
        status: 'done',
      },
      {
        id: 'eng-tl-2',
        timestamp: '09:28',
        phase: 'Modules implemented',
        toolActivity: 'TypeScript Code Synthesizer',
        summary: 'Implemented dispatch reducer, GSAP camera transition hooks, and route sync.',
        status: 'done',
      },
      {
        id: 'eng-tl-3',
        timestamp: '09:36',
        phase: 'Test suite executed',
        toolActivity: 'Static Analysis & Build Runner',
        summary: 'All 28 assertions green; production bundle verified.',
        status: 'active',
      },
    ],
    workspaceData: {
      kind: 'engineer',
      architectureSummary:
        'Event-driven TypeScript architecture separating canonical employee configuration, reactive execution telemetry, and department-specialized workspace views.',
      codeFiles: [
        {
          filename: 'src/engine/taskDispatcher.ts',
          language: 'TypeScript',
          status: 'Modified · Verified',
          code: `export interface TaskAssignmentPayload {
  agentId: AgentId;
  directive: string;
  origin: 'founder_direct' | 'orchestrator_delegation';
}

export function createExecutionPlan(payload: TaskAssignmentPayload) {
  const timestamp = new Date().toISOString();
  return {
    runId: \`run_\${payload.agentId}_\${Date.now()}\`,
    agentId: payload.agentId,
    directive: payload.directive.trim(),
    origin: payload.origin,
    initiatedAt: timestamp,
    stages: ['assigned', 'working', 'verifying', 'completed'] as const,
  };
}`,
        },
        {
          filename: 'src/api/deliverableSchema.ts',
          language: 'TypeScript',
          status: 'Verified · Strict',
          code: `export interface VerifiedDeliverable {
  id: string;
  agentId: AgentId;
  title: string;
  checksum: string;
  sections: ReadonlyArray<{
    heading: string;
    body: string;
  }>;
}

export function assertNonEmptyDeliverable(doc: VerifiedDeliverable): boolean {
  return doc.title.length > 0 && doc.sections.length > 0;
}`,
        },
      ],
      testSuites: [
        {
          suite: 'workspace-routing.spec.ts',
          passed: 9,
          total: 9,
          duration: '112ms',
          status: 'passing',
        },
        {
          suite: 'orchestrator-delegation.spec.ts',
          passed: 11,
          total: 11,
          duration: '164ms',
          status: 'passing',
        },
        {
          suite: 'reduced-motion-a11y.spec.ts',
          passed: 8,
          total: 8,
          duration: '134ms',
          status: 'passing',
        },
      ],
      buildMetrics: [
        { label: 'TypeScript Strict', value: '0 Errors' },
        { label: 'Test Assertions', value: '28 / 28 Passing' },
        { label: 'Core Bundle (gzip)', value: 'Clean · Tree-Shaken' },
        { label: 'Target Runtime', value: 'ES2022 + WebGL2' },
      ],
    },
  },
  {
    agentId: 'marketing',
    index: '04',
    name: 'AI Marketing Manager',
    shortName: 'Marketing',
    role: 'Brand Strategy, Editorial Narrative & Launch Campaigns',
    department: 'Marketing',
    description:
      'Shapes unmistakable category positioning, writes high-conviction editorial copy, plans launch sequences, and delivers campaign-ready creative assets.',
    responsibilities: [
      'Category narrative design, messaging hierarchy, and brand voice architecture',
      'Product launch playbooks, landing page copy, and founder announcement essays',
      'Channel distribution calendars and conversion copy refinement',
    ],
    visualIdentity: {
      motif: 'marketing',
      primaryHex: '#F4A259',
      secondaryHex: '#F8FAFC',
      signatureLabel: 'Harmonic Signal Ribbons',
    },
    status: 'ready',
    currentTask:
      'Refining launch manifesto, homepage value proposition hierarchy, and 14-day founder reveal sequence.',
    workspaceRoute: '/workspace/marketing',
    quickPrompts: [
      'Write a launch campaign narrative and landing page hero variants for technical founders.',
      'Draft a 5-part founder announcement sequence introducing our seven AI employees.',
      'Create a Product Hunt & Hacker News launch day messaging playbook without hype clichés.',
    ],
    executionBlueprint: [
      {
        phase: 'Brief aligned',
        toolActivity: 'Positioning & Audience Mapper',
        summaryTemplate: (task) => `Aligned campaign brief and target ICP tone for: "${task}"`,
      },
      {
        phase: 'Narrative structured',
        toolActivity: 'Editorial Messaging Studio',
        summaryTemplate: () =>
          'Established core value thesis, proof pillars, and anti-cliché voice guardrails.',
      },
      {
        phase: 'Drafts authored',
        toolActivity: 'Multi-Channel Copy Composer',
        summaryTemplate: () =>
          'Produced channel-native copy variants across landing hero, essay, and social threads.',
      },
      {
        phase: 'Campaign packaged',
        toolActivity: 'GTM Playbook Publisher',
        summaryTemplate: () =>
          'Delivered complete campaign kit and launch calendar to workspace deliverables.',
      },
    ],
    initialDeliverables: [
      {
        id: 'mkt-del-1',
        title: 'Q2 Public Beta Launch Playbook & Conversion Copy Kit',
        format: 'Campaign Playbook · v2.1',
        updatedAt: 'Updated 34m ago',
        summary:
          'Complete messaging system pairing restrained editorial authority with clear product demonstrations across founder communities.',
        sections: [
          {
            heading: 'Core Positioning Hook',
            body: 'Build Your Company. Without Building a Team. Operate seven specialized startup disciplines from a single calm command surface.',
          },
          {
            heading: 'Voice Guardrails',
            body: 'Speak with architectural clarity and concrete deliverables. Avoid sci-fi buzzwords, inflated vanity claims, or generic chatbot tropes.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'mkt-tl-1',
        timestamp: '08:50',
        phase: 'Brief aligned',
        toolActivity: 'Positioning & Audience Mapper',
        summary: 'Ingested competitive wedge findings from AI Researcher.',
        status: 'done',
      },
      {
        id: 'mkt-tl-2',
        timestamp: '09:04',
        phase: 'Drafts authored',
        toolActivity: 'Multi-Channel Copy Composer',
        summary: 'Completed founder manifesto, hero copy, and walkthrough script.',
        status: 'done',
      },
    ],
    workspaceData: {
      kind: 'marketing',
      brandPillars: [
        {
          pillar: 'Architectural Calm Over Dashboard Noise',
          positioning:
            'Present autonomous execution with the composure of a world-class design and engineering studio.',
        },
        {
          pillar: 'Inspectable Craft Over Black-Box Claims',
          positioning:
            'Lead every demo with real deliverables—research matrices, verified code, financial models, and hiring plans.',
        },
        {
          pillar: 'Founder-Led Taste & Final Authority',
          positioning:
            'AI employees handle operational heavy lifting while the founder directs strategy and signs off on every milestone.',
        },
      ],
      contentDrafts: [
        {
          id: 'draft-1',
          channel: 'Founder Launch Essay',
          title: 'Why Solo Founders Need Specialized Disciplines, Not Another Chat Window',
          tone: 'Editorial · High-Conviction',
          excerpt:
            'Every ambitious company begins with a gap between conviction and bandwidth. When intelligence is organized into accountable startup disciplines, a single founder can move with institutional precision...',
        },
        {
          id: 'draft-2',
          channel: 'Product Demo Walkthrough',
          title: '90-Second Live Delegation Script (Orchestrator → 6 Specialists)',
          tone: 'Crisp · Demonstrative',
          excerpt:
            'Enter one company objective on the command bar. Watch the AI CEO decompose scope, illuminate active specialist pathways, and return structured artifacts ready for approval...',
        },
        {
          id: 'draft-3',
          channel: 'Waitlist & Onboarding Email',
          title: 'Welcome to Your Autonomous Founding Team',
          tone: 'Direct · Warm',
          excerpt:
            'Your workspace is live with seven specialized AI employees standing by. Assign your first market teardown or technical spec in one sentence...',
        },
      ],
      campaignPlan: [
        {
          phase: 'Phase 01 · Thesis Seeding',
          window: 'Days 1–4',
          primaryChannel: 'Founder Essay & Technical X/LinkedIn',
          deliverable: 'Category Manifesto + Architecture Teardown',
        },
        {
          phase: 'Phase 02 · Live Workspace Reveal',
          window: 'Days 5–9',
          primaryChannel: 'Interactive Demo Video & Design Showcases',
          deliverable: '7-Workspace Cinematic Walkthrough',
        },
        {
          phase: 'Phase 03 · Open Beta Access',
          window: 'Days 10–14',
          primaryChannel: 'Product Communities & Direct Founder Invites',
          deliverable: 'Self-Serve Command Onboarding Cohort',
        },
      ],
    },
  },
  {
    agentId: 'finance',
    index: '05',
    name: 'AI Finance Manager',
    shortName: 'Finance',
    role: 'Budget Planning, Unit Economics & Runway Projections',
    department: 'Finance',
    description:
      'Models operating budgets, monitors unit economics and infrastructure margins, forecasts multi-quarter runway scenarios, and prepares disciplined financial reports.',
    responsibilities: [
      'Operating budget allocation, burn-rate tracking, and cash-runway scenario modeling',
      'SaaS unit economics, gross margin sensitivity, and compute cost estimation',
      'Board-ready financial summaries and capital efficiency guardrails',
    ],
    visualIdentity: {
      motif: 'finance',
      primaryHex: '#E2E8F0',
      secondaryHex: '#F29C50',
      signatureLabel: 'Calibrated Runway Matrix',
    },
    status: 'ready',
    currentTask:
      'Modeling 21-month lean seed operating budget and gross-margin sensitivity across inference tiers.',
    workspaceRoute: '/workspace/finance',
    quickPrompts: [
      'Model an 18-month lean pre-seed budget for $500k funding across cloud compute, GTM, and 2 hires.',
      'Estimate SaaS gross margins for a $79/mo founder plan factoring LLM inference costs.',
      'Prepare a 3-scenario revenue and cash-runway sensitivity table for investor diligence.',
    ],
    executionBlueprint: [
      {
        phase: 'Assumptions locked',
        toolActivity: 'Financial Parameter Parser',
        summaryTemplate: (task) => `Extracted capital, cost, and pricing assumptions for: "${task}"`,
      },
      {
        phase: 'Ledger modeled',
        toolActivity: 'Unit Economics & Burn Engine',
        summaryTemplate: () =>
          'Computed monthly fixed/variable burn, gross margin bands, and net cash flow.',
      },
      {
        phase: 'Scenarios stress-tested',
        toolActivity: 'Runway Sensitivity Simulator',
        summaryTemplate: () =>
          'Evaluated conservative, baseline, and accelerated growth cohorts across 4 quarters.',
      },
      {
        phase: 'Financial report issued',
        toolActivity: 'CFO Brief Generator',
        summaryTemplate: () =>
          'Published illustrative financial model and budget guardrails to deliverables.',
      },
    ],
    initialDeliverables: [
      {
        id: 'fin-del-1',
        title: 'Lean Seed Operating Model & Compute Margin Sensitivity (Demo Illustrative)',
        format: 'Financial Brief · 4 Scenarios',
        updatedAt: 'Updated 27m ago',
        summary:
          'Illustrative 4-quarter operating plan balancing cloud inference costs, GTM experiments, and selective founding hires while maintaining 21 months of runway.',
        sections: [
          {
            heading: 'Unit Economics Baseline (Illustrative)',
            body: 'Blended inference + hosting cost modeled at $11.40 per active workspace against $79/mo pro tier yields ~85.5% illustrative software gross margin.',
          },
          {
            heading: 'Capital Efficiency Rule',
            body: 'Gate incremental fixed payroll commitments until net new recurring revenue covers >65% of baseline infrastructure + GTM burn.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'fin-tl-1',
        timestamp: '09:05',
        phase: 'Assumptions locked',
        toolActivity: 'Financial Parameter Parser',
        summary: 'Synced competitor pricing tiers from AI Researcher dossier.',
        status: 'done',
      },
      {
        id: 'fin-tl-2',
        timestamp: '09:17',
        phase: 'Financial report issued',
        toolActivity: 'CFO Brief Generator',
        summary: 'Submitted Seed Operating Budget guardrails to Orchestrator approval queue.',
        status: 'done',
      },
    ],
    workspaceData: {
      kind: 'finance',
      budgetPlanning: [
        {
          category: 'Cloud, Inference & Vector Infrastructure',
          monthlyAllocation: '$6,200 / mo',
          sharePercent: 34,
          note: 'Tiered model routing + prompt caching enabled',
        },
        {
          category: 'Product Engineering & Design Tooling',
          monthlyAllocation: '$4,800 / mo',
          sharePercent: 26,
          note: 'Core CI/CD, observability, and security sandboxes',
        },
        {
          category: 'Go-To-Market & Creator Launch Experiments',
          monthlyAllocation: '$4,400 / mo',
          sharePercent: 24,
          note: 'Targeted technical community sponsorships & demos',
        },
        {
          category: 'Legal, Compliance & Operating Reserve',
          monthlyAllocation: '$3,000 / mo',
          sharePercent: 16,
          note: 'Corporate filings, SOC2 prep, and contingency buffer',
        },
      ],
      financialEstimates: [
        {
          label: 'Monthly Net Burn (Illustrative)',
          value: '$18,400',
          note: 'Lean AI-operated baseline',
        },
        {
          label: 'Projected Runway Window',
          value: '21.5 Months',
          note: 'At baseline seed reserve',
        },
        {
          label: 'Target Gross Margin',
          value: '85.5%',
          note: 'After inference & cloud costs',
        },
        {
          label: 'CAC Payback Target',
          value: '< 2.5 Months',
          note: 'Organic + product-led motion',
        },
      ],
      expenseAnalysis: [
        {
          item: 'Primary Model Inference Pool',
          cadence: 'Monthly Variable',
          amount: '$4,350',
          variance: '-8.2% via caching',
        },
        {
          item: 'Managed Database & Edge Hosting',
          cadence: 'Monthly Fixed + Usage',
          amount: '$1,850',
          variance: 'On budget',
        },
        {
          item: 'Launch Content & Community Distribution',
          cadence: 'Campaign Milestone',
          amount: '$4,400',
          variance: '+4.0% launch week',
        },
      ],
      revenueProjections: [
        {
          quarter: 'Q1 (Beta)',
          projectedArr: '$48k ARR',
          operatingBurn: '$18.4k/mo',
          netRunwayMonths: 21,
          barHeight: 28,
        },
        {
          quarter: 'Q2 (Launch)',
          projectedArr: '$165k ARR',
          operatingBurn: '$19.8k/mo',
          netRunwayMonths: 20,
          barHeight: 50,
        },
        {
          quarter: 'Q3 (Scale)',
          projectedArr: '$340k ARR',
          operatingBurn: '$22.5k/mo',
          netRunwayMonths: 22,
          barHeight: 74,
        },
        {
          quarter: 'Q4 (Default-Alive)',
          projectedArr: '$580k ARR',
          operatingBurn: '$25.0k/mo',
          netRunwayMonths: 26,
          barHeight: 96,
        },
      ],
    },
  },
  {
    agentId: 'hr',
    index: '06',
    name: 'AI HR Manager',
    shortName: 'HR Manager',
    role: 'Hiring Architecture, Talent Workflows & Onboarding Systems',
    department: 'People & Talent',
    description:
      'Plans lean hybrid human-AI org charts, authors high-signal job specifications, structures candidate evaluation rubrics, and prepares day-one onboarding handbooks.',
    responsibilities: [
      'Headcount sequencing for high-leverage human hires alongside AI specialists',
      'Outcome-driven job descriptions, technical scorecards, and interview loops',
      'Structured 30-60-90 day onboarding documentation and culture charters',
    ],
    visualIdentity: {
      motif: 'hr',
      primaryHex: '#CBD5E1',
      secondaryHex: '#E07D38',
      signatureLabel: 'Harmonic People Constellation',
    },
    status: 'ready',
    currentTask:
      'Preparing Founding Product Engineer scorecard, interview rubric, and 30-day onboarding handbook.',
    workspaceRoute: '/workspace/hr',
    quickPrompts: [
      'Draft a Founding Full-Stack Engineer job description and 4-stage technical evaluation rubric.',
      'Create a 30-60-90 day onboarding playbook for our first two human hires working with NovaMind.',
      'Design a lean 12-month hybrid org plan deciding which roles stay AI-operated vs. human-led.',
    ],
    executionBlueprint: [
      {
        phase: 'Role scope defined',
        toolActivity: 'Org & Competency Planner',
        summaryTemplate: (task) => `Mapped core outcomes and hybrid org interfaces for: "${task}"`,
      },
      {
        phase: 'Specification drafted',
        toolActivity: 'Role Scorecard Author',
        summaryTemplate: () =>
          'Authored outcome-based job description, evaluation criteria, and compensation band.',
      },
      {
        phase: 'Workflow calibrated',
        toolActivity: 'Interview & Onboarding Architect',
        summaryTemplate: () =>
          'Structured low-noise evaluation stages and day-one onboarding checklist.',
      },
      {
        phase: 'People pack published',
        toolActivity: 'Talent Playbook Formatter',
        summaryTemplate: () =>
          'Saved complete hiring & onboarding package to HR workspace deliverables.',
      },
    ],
    initialDeliverables: [
      {
        id: 'hr-del-1',
        title: 'Hybrid Org Blueprint & Founding Engineer Hiring Kit',
        format: 'Talent Playbook · v1.3',
        updatedAt: 'Updated 1h ago',
        summary:
          'Defines when to introduce key human builders alongside the 7 AI employees, complete with JD, work-sample prompt, and 30-day onboarding schedule.',
        sections: [
          {
            heading: 'Org Principle',
            body: 'Hire humans only for high-taste product direction, deep customer relationships, and novel systems work while keeping repeatable ops automated.',
          },
          {
            heading: 'Evaluation Standard',
            body: 'Replace trivia whiteboard rounds with a paid 3-hour collaborative architecture session reviewing real product scenarios.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'hr-tl-1',
        timestamp: 'Yesterday',
        phase: 'Role scope defined',
        toolActivity: 'Org & Competency Planner',
        summary: 'Aligned hiring triggers with AI Finance Manager runway guardrails.',
        status: 'done',
      },
      {
        id: 'hr-tl-2',
        timestamp: 'Yesterday',
        phase: 'People pack published',
        toolActivity: 'Talent Playbook Formatter',
        summary: 'Published Founding Product Engineer JD & 30-day onboarding guide.',
        status: 'done',
      },
    ],
    workspaceData: {
      kind: 'hr',
      hiringPlans: [
        {
          roleTitle: 'Founding Product & Systems Engineer',
          priority: 'P0 · Post-Beta Trigger',
          targetQuarter: 'Q2',
          compensationBand: '$165k–$195k + 1.25%–2.0% Equity',
        },
        {
          roleTitle: 'Founding Design & Interactive Motion Partner',
          priority: 'P1 · ARR Milestone',
          targetQuarter: 'Q3',
          compensationBand: '$155k–$180k + 0.75%–1.25% Equity',
        },
        {
          roleTitle: 'Head of Customer Partnerships',
          priority: 'P2 · Scale Trigger',
          targetQuarter: 'Q4',
          compensationBand: '$150k–$175k + 0.5%–1.0% Equity',
        },
      ],
      jobDescriptions: [
        {
          id: 'jd-1',
          title: 'Founding Product & Systems Engineer',
          location: 'Remote / Hybrid · High-Autonomy',
          mission:
            'Co-architect core agent runtime infrastructure, real-time workspace interfaces, and customer-facing reliability alongside the founder.',
          outcomes: [
            'Ship resilient multi-agent execution pipelines with sub-100ms UI state transitions.',
            'Own end-to-end TypeScript architecture across WebGL/Canvas surfaces and backend APIs.',
            'Shape engineering standards and direct NovaMind AI specialists as force multipliers.',
          ],
        },
        {
          id: 'jd-2',
          title: 'Founding Design & Motion Partner',
          location: 'Remote / Studio Sync',
          mission:
            'Elevate visual craft, spatial interaction choreography, and editorial storytelling across every product touchpoint.',
          outcomes: [
            'Maintain cohesive dark-studio visual language across web, docs, and launch films.',
            'Prototype tactile interactions directly in React, CSS, and shader parameters.',
          ],
        },
      ],
      recruitmentWorkflow: [
        {
          stage: '01 · Founder Vision & Craft Alignment',
          criteria: 'Product judgment, ownership mindset, and past shipped artifacts',
          turnaround: '30 min · Day 1',
        },
        {
          stage: '02 · Paid Collaborative Work Session',
          criteria: 'Real architectural problem-solving on scoped NovaMind module',
          turnaround: '3 hrs async/live · Day 4',
        },
        {
          stage: '03 · Systems Deep-Dive & Reference Check',
          criteria: 'Tradeoff clarity, communication rigor, and backchannel calibration',
          turnaround: '45 min · Day 7',
        },
        {
          stage: '04 · Transparent Offer & Equity Walkthrough',
          criteria: 'Clear salary/equity calculator and 30-60-90 onboarding preview',
          turnaround: '24h decision · Day 9',
        },
      ],
      onboardingDocs: [
        {
          title: 'Day-01 Architecture & Company Context Primer',
          audience: 'Engineering & Design',
          status: 'Ready',
        },
        {
          title: 'Working Effectively With Your 7 AI Specialists',
          audience: 'All Team Members',
          status: 'Ready',
        },
        {
          title: '30-60-90 Day Autonomy & Shipped Milestone Charter',
          audience: 'Founding Hires',
          status: 'Ready',
        },
      ],
    },
  },
  {
    agentId: 'operations',
    index: '07',
    name: 'AI Operations Manager',
    shortName: 'Operations',
    role: 'Workflow Cadence, Schedules, Dependencies & Execution Health',
    department: 'Operations',
    description:
      'Maintains company-wide operating rhythm, tracks cross-department task schedules and dependencies, clears execution bottlenecks, and compiles operational health reports.',
    responsibilities: [
      'Sprint cadence scheduling, milestone tracking, and critical-path governance',
      'Cross-department dependency mapping and handoff SLA verification',
      'Operational risk surfacing and weekly execution velocity digests',
    ],
    visualIdentity: {
      motif: 'operations',
      primaryHex: '#E07D38',
      secondaryHex: '#94A3B8',
      signatureLabel: 'Synchronized Pathway Grid',
    },
    status: 'working',
    currentTask:
      'Tracking Q2 launch critical-path dependencies and verifying cross-agent handoff SLAs.',
    workspaceRoute: '/workspace/operations',
    quickPrompts: [
      'Build a 14-day product launch runbook with daily milestones and cross-team dependencies.',
      'Audit current workflow bottlenecks between Engineering, Marketing, and Finance.',
      'Create a weekly founder operating cadence checklist and incident response SOP.',
    ],
    executionBlueprint: [
      {
        phase: 'Scope audited',
        toolActivity: 'Critical-Path Scanner',
        summaryTemplate: (task) => `Mapped milestones, owners, and sequence constraints for: "${task}"`,
      },
      {
        phase: 'Dependencies linked',
        toolActivity: 'Cross-Team Dependency Graph',
        summaryTemplate: () =>
          'Linked upstream/downstream handoffs across Research, Engineering, Marketing, Finance, and HR.',
      },
      {
        phase: 'Schedule calibrated',
        toolActivity: 'Cadence & SLA Scheduler',
        summaryTemplate: () =>
          'Assigned realistic timeboxes, checkpoint gates, and blocker escalation rules.',
      },
      {
        phase: 'Ops runbook published',
        toolActivity: 'Operations Report Compiler',
        summaryTemplate: () =>
          'Published operational schedule and workflow health report to workspace.',
      },
    ],
    initialDeliverables: [
      {
        id: 'ops-del-1',
        title: '14-Day Beta Launch Master Schedule & Dependency Runbook',
        format: 'Operations Runbook · v1.8',
        updatedAt: 'Updated 14m ago',
        summary:
          'Critical-path sequence linking research positioning lock, production build freeze, financial guardrail sign-off, and coordinated public launch.',
        sections: [
          {
            heading: 'Critical Path Status',
            body: 'Zero blocked workstreams. Engineering build verification and Marketing launch sequence are synchronized for Day-10 release gate.',
          },
          {
            heading: 'Escalation Protocol',
            body: 'Any cross-department handoff exceeding window triggers immediate Orchestrator re-routing and founder notification.',
          },
        ],
      },
    ],
    initialTimeline: [
      {
        id: 'ops-tl-1',
        timestamp: '09:10',
        phase: 'Dependencies linked',
        toolActivity: 'Cross-Team Dependency Graph',
        summary: 'Verified handoff contract between AI Researcher positioning brief and Marketing copy.',
        status: 'done',
      },
      {
        id: 'ops-tl-2',
        timestamp: '09:38',
        phase: 'Schedule calibrated',
        toolActivity: 'Cadence & SLA Scheduler',
        summary: 'Updated 14-day launch runbook after Engineering test suite passed.',
        status: 'active',
      },
    ],
    workspaceData: {
      kind: 'operations',
      currentOperations: [
        {
          workstream: 'Public Beta Build & QA Freeze',
          ownerAgent: 'AI Engineer',
          cadence: 'Continuous · Pre-Release',
          health: 'On Track',
        },
        {
          workstream: 'Competitive Positioning & Pricing Lock',
          ownerAgent: 'AI Researcher + AI Finance',
          cadence: 'Milestone Gate 01',
          health: 'On Track',
        },
        {
          workstream: 'Launch Narrative & Demo Asset Sequence',
          ownerAgent: 'AI Marketing Manager',
          cadence: '14-Day Rollout',
          health: 'Synchronizing',
        },
        {
          roleTitle: undefined,
          workstream: 'Post-Beta Founding Engineer Pipeline',
          ownerAgent: 'AI HR Manager',
          cadence: 'Staged for Q2 Gate',
          health: 'On Track',
        } as {
          workstream: string;
          ownerAgent: string;
          cadence: string;
          health: 'On Track' | 'Synchronizing';
        },
      ],
      taskSchedules: [
        {
          window: 'Days 01–03',
          milestone: 'Lock category positioning wedge & pricing guardrails',
          assignedRole: 'Researcher + Finance',
          state: 'Completed',
        },
        {
          window: 'Days 04–07',
          milestone: 'Ship 7 immersive agent workspaces & cinematic zoom transition',
          assignedRole: 'Engineer',
          state: 'In Progress',
        },
        {
          window: 'Days 08–10',
          milestone: 'Finalize launch essay, walkthrough film, and founder waitlist sequence',
          assignedRole: 'Marketing',
          state: 'Scheduled',
        },
        {
          window: 'Days 11–14',
          milestone: 'Public cohort onboarding & Founding Engineer outreach',
          assignedRole: 'Orchestrator + HR',
          state: 'Scheduled',
        },
      ],
      dependencies: [
        {
          upstream: 'AI Researcher · Wedge Dossier',
          downstream: 'AI Marketing · Launch Narrative',
          artifactHandoff: 'Verified ICP & competitor gap matrix',
          status: 'Cleared',
        },
        {
          upstream: 'AI Finance · Margin Guardrails',
          downstream: 'AI HR · Founding Hire Trigger',
          artifactHandoff: '21-month runway threshold check',
          status: 'Cleared',
        },
        {
          upstream: 'AI Engineer · Production Build',
          downstream: 'AI Marketing · Walkthrough Demo',
          artifactHandoff: 'Verified 7-route interactive workspace',
          status: 'Active Sync',
        },
      ],
      workflowProgress: [
        {
          label: 'Market & Financial Readiness',
          percent: 94,
          detail: 'Positioning dossier & operating model complete; awaiting final founder approval.',
        },
        {
          label: 'Platform & Workspace Engineering',
          percent: 88,
          detail: 'Core 3D sphere, Living Workforce hub, and 7 workspaces passing checks.',
        },
        {
          label: 'Go-To-Market & Launch Assets',
          percent: 82,
          detail: 'Manifesto, landing copy, and 14-day channel rollout staged.',
        },
        {
          label: 'Org & Post-Launch Scaling SOPs',
          percent: 90,
          detail: 'Founding engineer hiring kit and onboarding docs ready.',
        },
      ],
    },
  },
];

export const AGENTS_BY_ID: Record<AgentId, AgentConfig> = AGENTS.reduce(
  (acc, agent) => {
    acc[agent.agentId] = agent;
    return acc;
  },
  {} as Record<AgentId, AgentConfig>
);

export const SPECIALIST_AGENTS: AgentConfig[] = AGENTS.filter(
  (a) => a.agentId !== 'orchestrator'
);

export function isValidAgentId(value: string): value is AgentId {
  return (
    value === 'orchestrator' ||
    value === 'researcher' ||
    value === 'engineer' ||
    value === 'marketing' ||
    value === 'finance' ||
    value === 'hr' ||
    value === 'operations'
  );
}
