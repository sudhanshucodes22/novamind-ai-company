import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import type {
  AgentConfig,
  AgentId,
  DeliverableArtifact,
} from '../data/agents';
import {
  useCompany,
  type PendingJarvisMission,
} from '../context/CompanyContext';
import {
  deleteJarvisThread,
  fetchJarvisThread,
  postJarvisExecute,
  putJarvisThread,
  type BackendEngineMode,
  type JarvisHistoryTurn,
} from '../services/api';
import AgentMotif from './AgentMotif';
import { JarvisReactorCore, SpotlightCard } from './MotionPrimitives';

export interface JarvisAccent {
  hex: string;
  glow: string;
  pillClass: string;
  textClass: string;
}

interface JarvisStep {
  id: string;
  title: string;
  detail: string;
  status: 'pending' | 'running' | 'done';
}

interface JarvisFinalAnswer {
  headline: string;
  summary: string;
  keyPoints: Array<{ label: string; text: string }>;
  nextStep: string;
  followUps: string[];
}

type JarvisMessage =
  | {
    id: string;
    role: 'user';
    content: string;
    timestamp: string;
    originLabel?: string;
  }
  | {
    id: string;
    role: 'agent';
    prompt: string;
    timestamp: string;
    phase: 'thinking' | 'executing' | 'streaming' | 'done';
    thinkingSummary: string[];
    steps: JarvisStep[];
    progressPercent: number;
    finalAnswer: JarvisFinalAnswer;
    streamedLength: number;
    showThinking: boolean;
  };

const CONVERSATION_STORE = new Map<AgentId, JarvisMessage[]>();

function nowClock(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function cleanTopic(prompt: string): string {
  const trimmed = prompt.trim().replace(/\s+/g, ' ');
  return trimmed.length > 78 ? `${trimmed.slice(0, 75)}...` : trimmed;
}

function buildJarvisPlan(
  agent: AgentConfig,
  userPrompt: string
): {
  thinkingSummary: string[];
  steps: JarvisStep[];
  finalAnswer: JarvisFinalAnswer;
} {
  const topic = cleanTopic(userPrompt);
  const id = agent.agentId;

  const stepBlueprints: Record<
    AgentId,
    Array<{ title: string; detail: (t: string) => string }>
  > = {
    orchestrator: [
      {
        title: 'Decomposing founder objective',
        detail: (t) => `Mapping strategic milestones & ownership for “${t}”.`,
      },
      {
        title: 'Routing specialist assignments',
        detail: () =>
          'Syncing parallel workstreams across Research, Engineering, Marketing & Finance.',
      },
      {
        title: 'Cross-checking dependencies',
        detail: () =>
          'Verifying launch sequence, budget guardrails, and timeline risks.',
      },
      {
        title: 'Compiling executive action plan',
        detail: () =>
          'Packaging decision gates and department deliverables for founder sign-off.',
      },
    ],
    researcher: [
      {
        title: 'Scoping market & query parameters',
        detail: (t) =>
          `Defining primary market segments, buyer personas, and benchmarks for “${t}”.`,
      },
      {
        title: 'Collecting competitor & pricing signals',
        detail: () =>
          'Benchmarking top category incumbents, tier packaging, and feature gaps.',
      },
      {
        title: 'Synthesizing whitespace wedges',
        detail: () =>
          'Cross-checking buyer pain points against underserved workflow opportunities.',
      },
      {
        title: 'Drafting executive intelligence brief',
        detail: () =>
          'Structuring evidence-backed recommendations ready for founder review.',
      },
    ],
    engineer: [
      {
        title: 'Analyzing architecture & constraints',
        detail: (t) =>
          `Evaluating data contracts, API surfaces, and failure modes for “${t}”.`,
      },
      {
        title: 'Drafting typed module blueprint',
        detail: () =>
          'Designing clean TypeScript interfaces, state flows, and modular boundaries.',
      },
      {
        title: 'Running verification & edge-case audit',
        detail: () =>
          'Checking latency budgets, error recovery, and automated test coverage.',
      },
      {
        title: 'Packaging implementation spec',
        detail: () =>
          'Preparing build-ready code structure and rollout checklist.',
      },
    ],
    marketing: [
      {
        title: 'Defining positioning & audience hook',
        detail: (t) =>
          `Isolating the sharpest founder value proposition for “${t}”.`,
      },
      {
        title: 'Crafting messaging & channel angles',
        detail: () =>
          'Writing hero narrative, launch post copy, and high-conversion waitlist hooks.',
      },
      {
        title: 'Sequencing 14-day launch cadence',
        detail: () =>
          'Mapping teaser, founder story, demo reveal, and community rollout windows.',
      },
      {
        title: 'Finalizing GTM campaign brief',
        detail: () =>
          'Bundling ready-to-publish copy drafts and channel KPI targets.',
      },
    ],
    finance: [
      {
        title: 'Modeling baseline cost & unit economics',
        detail: (t) =>
          `Quantifying infrastructure, burn rate, and gross-margin drivers for “${t}”.`,
      },
      {
        title: 'Stress-testing runway scenarios',
        detail: () =>
          'Comparing conservative, base, and growth revenue trajectories over 18–21 months.',
      },
      {
        title: 'Setting department budget guardrails',
        detail: () =>
          'Allocating monthly spend caps across cloud, inference, and GTM channels.',
      },
      {
        title: 'Compiling executive financial brief',
        detail: () =>
          'Summarizing key levers, break-even targets, and founder sign-off thresholds.',
      },
    ],
    hr: [
      {
        title: 'Auditing capability gaps & org sequence',
        detail: (t) =>
          `Mapping which work stays autonomous vs. high-leverage human roles for “${t}”.`,
      },
      {
        title: 'Drafting role scorecard & rubric',
        detail: () =>
          'Defining 90-day outcomes, interview stages, and compensation bands.',
      },
      {
        title: 'Building 30-day onboarding playbook',
        detail: () =>
          'Structuring day-one context handoffs and hybrid human-AI collaboration rituals.',
      },
      {
        title: 'Finalizing lean talent brief',
        detail: () =>
          'Packaging hiring priority order and ready-to-use job specifications.',
      },
    ],
    operations: [
      {
        title: 'Mapping milestones & critical path',
        detail: (t) =>
          `Sequencing cross-department deliverables and deadlines for “${t}”.`,
      },
      {
        title: 'Identifying upstream dependencies',
        detail: () =>
          'Linking research sign-off, engineering freeze, and marketing launch windows.',
      },
      {
        title: 'Checking SLA & readiness risks',
        detail: () =>
          'Flagging bottleneck handoffs and assigning fallback owners.',
      },
      {
        title: 'Publishing operational runbook',
        detail: () =>
          'Consolidating week-by-week cadence and launch-day checklist.',
      },
    ],
  };

  const rawSteps = stepBlueprints[id] ?? stepBlueprints.researcher;
  const steps: JarvisStep[] = rawSteps.map((s, idx) => ({
    id: `step-${idx + 1}`,
    title: s.title,
    detail: s.detail(topic),
    status: 'pending',
  }));

  const thinkingSummary = [
    `Parsed founder mission: “${topic}”.`,
    `Selected ${agent.department} execution playbook (4 structured stages with live checkpoints).`,
    `Prioritizing concise, decision-ready output tailored to ${agent.name}’s domain so you can act immediately.`,
  ];

  const domainKeyPoints: Record<
    AgentId,
    Array<{ label: string; text: string }>
  > = {
    orchestrator: [
      {
        label: 'Primary Strategy',
        text: `Anchor “${topic}” around a tight 14-day execution sprint with clear ownership per department.`,
      },
      {
        label: 'Parallel Delegation',
        text: 'Research validates positioning while Engineering locks core build scope and Marketing preps launch copy.',
      },
      {
        label: 'Founder Control Gate',
        text: 'All public launches and budget shifts queue cleanly for one-click founder approval before shipping.',
      },
    ],
    researcher: [
      {
        label: 'Market Wedge',
        text: `Regarding “${topic}”, incumbents over-index on generic chat threads—leaving high demand for structured, deliverable-first workflows.`,
      },
      {
        label: 'Pricing Signal',
        text: 'Solo founders & lean seed teams convert fastest at transparent $49–$149/mo tiers tied to real outputs rather than per-seat bloat.',
      },
      {
        label: 'Differentiation Edge',
        text: 'Combining transparent step-by-step execution progress with exportable Markdown briefs lifts perceived trust and retention.',
      },
    ],
    engineer: [
      {
        label: 'Architecture Choice',
        text: `For “${topic}”, isolate typed state contracts and modular service adapters so UI and execution logic evolve cleanly.`,
      },
      {
        label: 'Reliability & Verification',
        text: 'Enforce strict TypeScript schemas, graceful retry paths on failed steps, and automated smoke checks before release.',
      },
      {
        label: 'Rollout Scope',
        text: 'Ship the vertical slice behind clean feature boundaries first, then expand telemetry and integrations iteratively.',
      },
    ],
    marketing: [
      {
        label: 'Core Hook',
        text: `Position “${topic}” around speed-to-execution: one clear founder goal turning into finished multi-department work.`,
      },
      {
        label: 'Launch Sequence',
        text: 'Lead with a 60-second interactive walkthrough clip, follow with a crisp founder manifesto thread, and close with waitlist access.',
      },
      {
        label: 'Conversion Driver',
        text: 'Show concrete before/after deliverables directly in the landing experience instead of abstract feature lists.',
      },
    ],
    finance: [
      {
        label: 'Runway Guardrail',
        text: `Structuring “${topic}” under lean cloud + variable inference caps keeps baseline burn disciplined and preserves 18–21 months of runway.`,
      },
      {
        label: 'Margin Target',
        text: 'Design tier pricing to sustain 80%+ software gross margins even under heavy multi-step agent runs.',
      },
      {
        label: 'Capital Efficiency',
        text: 'Defer fixed headcount until repeatable customer pull validates core unit economics.',
      },
    ],
    hr: [
      {
        label: 'Hybrid Org Priority',
        text: `For “${topic}”, keep operational execution automated first and reserve early hires for high-leverage product & customer ownership.`,
      },
      {
        label: 'Role Scorecard',
        text: 'Anchor interviews on real work samples and clear 30/60/90-day shipped outcomes rather than generic pedigree.',
      },
      {
        label: 'Onboarding Cadence',
        text: 'Pair every new hire with shared workspace briefs so day-one ramp takes hours instead of weeks.',
      },
    ],
    operations: [
      {
        label: 'Critical Path',
        text: `Sequence “${topic}” into three locked gates: Scope Lock (Days 1–3) → Parallel Build (Days 4–10) → Launch Readiness (Days 11–14).`,
      },
      {
        label: 'Handoff Sync',
        text: 'Eliminate bottlenecks by sharing one live milestone tracker across Research, Engineering, Marketing, and Finance.',
      },
      {
        label: 'Risk Mitigation',
        text: 'Run a 48-hour pre-launch freeze with clear rollback criteria and founder sign-off.',
      },
    ],
  };

  const domainFollowUps: Record<AgentId, string[]> = {
    orchestrator: [
      'Break this into a week-by-week founder execution plan',
      'Flag the top 3 launch risks to approve first',
    ],
    researcher: [
      'Compare pricing tiers across the top 3 competitors',
      'Draft buyer interview questions to validate this wedge',
    ],
    engineer: [
      'Generate the TypeScript API interfaces for this spec',
      'Write a verification checklist before shipping to prod',
    ],
    marketing: [
      'Write a crisp founder launch post for X and LinkedIn',
      'Draft 3 high-converting homepage headline variants',
    ],
    finance: [
      'Model a 12-month conservative vs. growth revenue table',
      'Show where we can trim 15% of monthly burn safely',
    ],
    hr: [
      'Write the full job description for our first key hire',
      'Create a 30-day onboarding checklist for this role',
    ],
    operations: [
      'Turn this into a day-by-day 14-day launch schedule',
      'Highlight upstream dependencies that could slip the date',
    ],
  };

  return {
    thinkingSummary,
    steps,
    finalAnswer: {
      headline: `${agent.department} Execution Brief — ${topic}`,
      summary: `Mission complete. I analyzed “${topic}” across all four ${agent.department.toLowerCase()} stages and synthesized a structured, founder-ready brief below. A copy has also been synced to your workspace deliverables.`,
      keyPoints: domainKeyPoints[id] ?? domainKeyPoints.researcher,
      nextStep: `Review the key takeaways above, export as Markdown if needed, or send a follow-up instruction below to go deeper.`,
      followUps: domainFollowUps[id] ?? domainFollowUps.researcher,
    },
  };
}

function downloadAnswerMarkdown(
  agent: AgentConfig,
  msg: Extract<JarvisMessage, { role: 'agent' }>
) {
  const { finalAnswer } = msg;
  const lines = [
    `# ${finalAnswer.headline}`,
    ``,
    `- **Agent**: ${agent.name}`,
    `- **Prompt**: ${msg.prompt}`,
    `- **Completed**: ${msg.timestamp}`,
    ``,
    `## Executive Summary`,
    finalAnswer.summary,
    ``,
    `## Key Findings & Actions`,
    ...finalAnswer.keyPoints.map((kp) => `- **${kp.label}**: ${kp.text}`),
    ``,
    `## Recommended Next Step`,
    finalAnswer.nextStep,
    ``,
  ];
  const blob = new Blob([lines.join('\n')], {
    type: 'text/markdown;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = msg.prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);
  link.download = `novamind-${agent.agentId}-${slug || 'brief'}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const CONSUMED_MISSION_IDS = new Set<string>();
const HYDRATED_THREADS = new Set<AgentId>();

interface JarvisAgentConsoleProps {
  agent: AgentConfig;
  accent: JarvisAccent;
  backendEngine?: BackendEngineMode;
  pendingMission?: PendingJarvisMission;
  onConsumePendingMission?: () => void;
  onSyncDeliverable?: (doc: DeliverableArtifact) => void;
  onDispatchTask: (prompt: string) => void;
  onOpenDeliverables: () => void;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export default function JarvisAgentConsole({
  agent,
  accent,
  backendEngine,
  pendingMission,
  onConsumePendingMission,
  onSyncDeliverable,
  onDispatchTask,
  onOpenDeliverables,
}: JarvisAgentConsoleProps) {
  const [messages, setMessages] = useState<JarvisMessage[]>(
    () => CONVERSATION_STORE.get(agent.agentId) ?? []
  );
  const [input, setInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [liveEngine, setLiveEngine] = useState<BackendEngineMode>(
    backendEngine ?? 'local-fallback'
  );
  const [liveModel, setLiveModel] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [voiceHint, setVoiceHint] = useState<string | null>(null);
  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const speechRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceBaseInputRef = useRef<string>('');
  const voiceHintTimerRef = useRef<number | null>(null);

  const showTransientVoiceHint = (msg: string) => {
    setVoiceHint(msg);
    if (voiceHintTimerRef.current !== null) {
      window.clearTimeout(voiceHintTimerRef.current);
    }
    voiceHintTimerRef.current = window.setTimeout(() => {
      setVoiceHint(null);
      voiceHintTimerRef.current = null;
    }, 3500);
  };

  const stopVoiceRecognition = () => {
    if (speechRef.current) {
      try {
        speechRef.current.abort();
      } catch {
        // Ignore already-stopped recognition
      }
      speechRef.current = null;
    }
    setIsListening(false);
  };

  const toggleVoiceListening = () => {
    if (isListening) {
      if (speechRef.current) {
        try {
          speechRef.current.stop();
        } catch {
          stopVoiceRecognition();
        }
      } else {
        setIsListening(false);
      }
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showTransientVoiceHint('Voice input requires Chrome, Edge, or Safari.');
      return;
    }

    stopVoiceRecognition();
    const recognition = new Ctor();
    recognition.lang = voiceLang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    voiceBaseInputRef.current = input.trim();

    recognition.onstart = () => {
      setIsListening(true);
      setVoiceHint(null);
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      const cleanTranscript = transcript.trim();
      const base = voiceBaseInputRef.current;
      setInput(base ? `${base} ${cleanTranscript}` : cleanTranscript);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      speechRef.current = null;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        showTransientVoiceHint('Allow microphone permission in browser to talk to JARVIS.');
      } else if (event.error === 'no-speech') {
        showTransientVoiceHint('No speech detected — tap the mic and speak clearly.');
      } else if (event.error !== 'aborted') {
        showTransientVoiceHint(`Voice input stopped (${event.error}).`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      speechRef.current = null;
    };

    speechRef.current = recognition;
    try {
      recognition.start();
    } catch {
      stopVoiceRecognition();
      showTransientVoiceHint('Could not start microphone — try again.');
    }
  };

  const { companyObjective, updateCompanyObjective, recentDeliverables } =
    useCompany();
  const [isEditingObjective, setIsEditingObjective] = useState(false);
  const [objectiveDraft, setObjectiveDraft] = useState(companyObjective);
  const [isSavingObjective, setIsSavingObjective] = useState(false);
  const [syncedPeers, setSyncedPeers] = useState<string[]>([]);

  const peerDeliverableNames = Array.from(
    new Set(
      recentDeliverables
        .filter((d) => d.agentId !== agent.agentId && !d.isDemo)
        .map((d) => d.agentName)
    )
  ).slice(0, 4);
  const displayedPeerNames =
    syncedPeers.length > 0 ? syncedPeers : peerDeliverableNames;

  useEffect(() => {
    if (!isEditingObjective) {
      setObjectiveDraft(companyObjective);
    }
  }, [companyObjective, isEditingObjective]);

  useEffect(() => {
    setSyncedPeers([]);
    stopVoiceRecognition();
    return () => {
      stopVoiceRecognition();
      if (voiceHintTimerRef.current !== null) {
        window.clearTimeout(voiceHintTimerRef.current);
      }
    };
  }, [agent.agentId]);

  const timersRef = useRef<number[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const activeAgentMsgIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (backendEngine) {
      setLiveEngine(backendEngine);
    }
  }, [backendEngine]);

  const clearAllTimers = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  };

  useEffect(() => {
    let cancelled = false;
    clearAllTimers();
    setIsRunning(false);
    setInput('');
    activeAgentMsgIdRef.current = null;

    const cached = CONVERSATION_STORE.get(agent.agentId) ?? [];
    setMessages(cached);

    if (!HYDRATED_THREADS.has(agent.agentId) && cached.length === 0) {
      void fetchJarvisThread<JarvisMessage>(agent.agentId).then((remote) => {
        if (cancelled) return;
        HYDRATED_THREADS.add(agent.agentId);
        if (
          remote &&
          remote.length > 0 &&
          activeAgentMsgIdRef.current === null &&
          (CONVERSATION_STORE.get(agent.agentId) ?? []).length === 0
        ) {
          const normalized: JarvisMessage[] = remote.map((m) =>
            m.role === 'agent' && m.phase !== 'done'
              ? {
                  ...m,
                  phase: 'done',
                  progressPercent: 100,
                  streamedLength: m.finalAnswer.summary.length,
                  steps: m.steps.map((s) => ({ ...s, status: 'done' })),
                }
              : m
          );
          CONVERSATION_STORE.set(agent.agentId, normalized);
          setMessages(normalized);
        }
      });
    }

    return () => {
      cancelled = true;
      clearAllTimers();
    };
  }, [agent.agentId]);

  useEffect(() => {
    if (!pendingMission || CONSUMED_MISSION_IDS.has(pendingMission.id)) {
      return;
    }
    const mission = pendingMission;
    const preLaunchTimer = window.setTimeout(() => {
      if (CONSUMED_MISSION_IDS.has(mission.id)) return;
      CONSUMED_MISSION_IDS.add(mission.id);
      onConsumePendingMission?.();
      runMission(mission.prompt, {
        skipContextDispatch: true,
        force: true,
        originLabel: 'Routed from AI CEO Command',
      });
    }, 45);

    return () => {
      window.clearTimeout(preLaunchTimer);
    };
  }, [agent.agentId, pendingMission]);

  useEffect(() => {
    CONVERSATION_STORE.set(agent.agentId, messages);
  }, [agent.agentId, messages]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const updateAgentMessage = (
    msgId: string,
    updater: (
      msg: Extract<JarvisMessage, { role: 'agent' }>
    ) => Extract<JarvisMessage, { role: 'agent' }>,
    persistToBackend = false
  ) => {
    setMessages((prev) => {
      const next = prev.map((m) =>
        m.id === msgId && m.role === 'agent' ? updater(m) : m
      );
      if (persistToBackend) {
        CONVERSATION_STORE.set(agent.agentId, next);
        void putJarvisThread(agent.agentId, next);
      }
      return next;
    });
  };

  const handleStop = () => {
    clearAllTimers();
    const activeId = activeAgentMsgIdRef.current;
    if (activeId) {
      updateAgentMessage(
        activeId,
        (m) => ({
          ...m,
          phase: 'done',
          progressPercent: 100,
          streamedLength: m.finalAnswer.summary.length,
          steps: m.steps.map((s) => ({ ...s, status: 'done' })),
        }),
        true
      );
    }
    activeAgentMsgIdRef.current = null;
    setIsRunning(false);
  };

  const handleResetChat = () => {
    clearAllTimers();
    activeAgentMsgIdRef.current = null;
    setIsRunning(false);
    setMessages([]);
    CONVERSATION_STORE.set(agent.agentId, []);
    void deleteJarvisThread(agent.agentId);
  };

  const runMission = (
    rawPrompt: string,
    options?: {
      skipContextDispatch?: boolean;
      force?: boolean;
      originLabel?: string;
    }
  ) => {
    const prompt = rawPrompt.trim();
    if (!prompt || (isRunning && !options?.force)) return;

    clearAllTimers();
    setInput('');
    setIsRunning(true);

    if (!options?.skipContextDispatch) {
      onDispatchTask(prompt);
    }

    const ts = nowClock();
    const userMsgId = `u-${Date.now()}`;
    const agentMsgId = `a-${Date.now() + 1}`;
    activeAgentMsgIdRef.current = agentMsgId;

    const fallbackPlan = buildJarvisPlan(agent, prompt);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const userMessage: JarvisMessage = {
      id: userMsgId,
      role: 'user',
      content: prompt,
      timestamp: ts,
      originLabel: options?.originLabel,
    };

    const initialAgentMessage: Extract<JarvisMessage, { role: 'agent' }> = {
      id: agentMsgId,
      role: 'agent',
      prompt,
      timestamp: ts,
      phase: 'thinking',
      thinkingSummary: fallbackPlan.thinkingSummary,
      steps: fallbackPlan.steps,
      progressPercent: 8,
      finalAnswer: fallbackPlan.finalAnswer,
      streamedLength: 0,
      showThinking: true,
    };

    const priorMessages = CONVERSATION_STORE.get(agent.agentId) ?? [];
    const history: JarvisHistoryTurn[] = priorMessages.slice(-8).map((m) =>
      m.role === 'user'
        ? { role: 'user', content: m.content }
        : {
            role: 'assistant',
            content: [
              `${m.finalAnswer.headline}: ${m.finalAnswer.summary}`,
              ...m.finalAnswer.keyPoints.map((kp) => `${kp.label}: ${kp.text}`),
            ]
              .join(' | ')
              .slice(0, 1200),
          }
    );

    setMessages((prev) => [...prev, userMessage, initialAgentMessage]);

    const ac = new AbortController();
    abortControllerRef.current = ac;

    const minThinkingPromise = new Promise<void>((resolve) => {
      if (prefersReduced) {
        resolve();
        return;
      }
      const t = window.setTimeout(resolve, 680);
      timersRef.current.push(t);
    });

    void Promise.all([
      postJarvisExecute(agent.agentId, prompt, { history, signal: ac.signal }),
      minThinkingPromise,
    ]).then(([apiResult]) => {
      if (ac.signal.aborted || activeAgentMsgIdRef.current !== agentMsgId) {
        return;
      }

      const resolvedPlan = apiResult?.plan ?? fallbackPlan;
      if (apiResult) {
        setLiveEngine(apiResult.engine);
        if (apiResult.model) {
          setLiveModel(apiResult.model);
        }
        if (apiResult.sharedContext?.syncedPeers) {
          setSyncedPeers(apiResult.sharedContext.syncedPeers);
        }
        if (!apiResult.isGreeting) {
          onSyncDeliverable?.(apiResult.deliverable);
        }
      }

      if (prefersReduced) {
        updateAgentMessage(
          agentMsgId,
          (m) => ({
            ...m,
            phase: 'done',
            thinkingSummary: resolvedPlan.thinkingSummary,
            steps: resolvedPlan.steps.map((s) => ({ ...s, status: 'done' })),
            progressPercent: 100,
            finalAnswer: resolvedPlan.finalAnswer,
            streamedLength: resolvedPlan.finalAnswer.summary.length,
            showThinking: false,
          }),
          true
        );
        setIsRunning(false);
        activeAgentMsgIdRef.current = null;
        return;
      }

      const stepDuration = 540;
      const totalSteps = resolvedPlan.steps.length;

      updateAgentMessage(agentMsgId, (m) => ({
        ...m,
        thinkingSummary: resolvedPlan.thinkingSummary,
        steps: resolvedPlan.steps,
        finalAnswer: resolvedPlan.finalAnswer,
      }));

      resolvedPlan.steps.forEach((_, idx) => {
        const startTime = idx * stepDuration;
        const tStart = window.setTimeout(() => {
          updateAgentMessage(agentMsgId, (m) => ({
            ...m,
            phase: 'executing',
            progressPercent: Math.round(((idx + 0.45) / totalSteps) * 100),
            steps: m.steps.map((s, sIdx) => ({
              ...s,
              status:
                sIdx < idx ? 'done' : sIdx === idx ? 'running' : 'pending',
            })),
          }));
        }, startTime);
        timersRef.current.push(tStart);
      });

      const stepsEndTime = totalSteps * stepDuration;
      const tStreamStart = window.setTimeout(() => {
        updateAgentMessage(agentMsgId, (m) => ({
          ...m,
          phase: 'streaming',
          progressPercent: 100,
          showThinking: false,
          steps: m.steps.map((s) => ({ ...s, status: 'done' })),
        }));

        const fullSummary = resolvedPlan.finalAnswer.summary;
        let cursor = 0;
        const chunk = Math.max(12, Math.ceil(fullSummary.length / 18));

        const intervalId = window.setInterval(() => {
          cursor = Math.min(fullSummary.length, cursor + chunk);
          const finished = cursor >= fullSummary.length;

          updateAgentMessage(
            agentMsgId,
            (m) => ({
              ...m,
              streamedLength: cursor,
              phase: finished ? 'done' : 'streaming',
            }),
            finished
          );

          if (finished) {
            window.clearInterval(intervalId);
            setIsRunning(false);
            activeAgentMsgIdRef.current = null;
          }
        }, 34);

        timersRef.current.push(intervalId);
      }, stepsEndTime);

      timersRef.current.push(tStreamStart);
    });
  };

  const handleCopy = (msg: Extract<JarvisMessage, { role: 'agent' }>) => {
    const plain = [
      msg.finalAnswer.headline,
      '',
      msg.finalAnswer.summary,
      '',
      ...msg.finalAnswer.keyPoints.map((kp) => `• ${kp.label}: ${kp.text}`),
    ].join('\n');
    navigator.clipboard?.writeText(plain).catch(() => { });
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const activeAgentMsg = [...messages]
    .reverse()
    .find(
      (m): m is Extract<JarvisMessage, { role: 'agent' }> => m.role === 'agent'
    );

  const reactorState: 'idle' | 'typing' | 'thinking' | 'complete' = isRunning
    ? 'thinking'
    : input.trim().length > 0
      ? 'typing'
      : activeAgentMsg?.phase === 'done'
        ? 'complete'
        : 'idle';

  const hudStatusLabel = !isRunning
    ? 'JARVIS ONLINE · READY'
    : activeAgentMsg?.phase === 'thinking'
      ? 'THINKING & PLANNING...'
      : activeAgentMsg?.phase === 'executing'
        ? `EXECUTING · ${activeAgentMsg.progressPercent}%`
        : 'COMPOSING BRIEF...';

  return (
    <section
      aria-label={`${agent.name} JARVIS Agent Console`}
      style={{
        backgroundImage: `radial-gradient(85% 50% at 50% 0%, ${accent.glow.replace('0.36', '0.13')} 0%, transparent 60%), linear-gradient(170deg, rgba(20, 21, 30, 0.96) 0%, rgba(10, 11, 16, 0.98) 52%, rgba(6, 7, 10, 0.99) 100%)`,
        borderColor: `${accent.hex}50`,
        boxShadow: `0 30px 70px -18px rgba(0,0,0,0.96), 0 0 42px -16px ${accent.glow}, inset 0 1.5px 0 rgba(255,255,255,0.2)`,
      }}
      className="how-cube-box rounded-3xl flex flex-col overflow-hidden h-[calc(100vh-225px)] min-h-[540px]"
    >
      {/* SLEEK TOP HUD BAR */}
      <div className="px-5 sm:px-8 py-4 border-b border-white/[0.08] bg-[#090a0f]/85 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3.5 min-w-0">
          <JarvisReactorCore
            size="sm"
            state={reactorState}
            accentHex={accent.hex}
            accentGlow={accent.glow}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[20px] sm:text-[23px] font-extrabold text-white tracking-[-0.02em] truncate">
                {agent.name}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${isRunning
                  ? accent.pillClass
                  : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
                  }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${isRunning
                    ? 'bg-amber-bright animate-pulse'
                    : 'bg-emerald-400 shadow-[0_0_8px_#34D399]'
                    }`}
                />
                <span>{hudStatusLabel}</span>
              </span>
            </div>
            <div className="font-mono text-[11px] text-chalk-300 truncate mt-0.5">
              {agent.department} · {agent.role}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {messages.length > 0 && (
            <span
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-500/12 border border-sky-400/35 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-sky-300"
              title="Multi-turn conversation memory active across follow-ups"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              <span>
                Memory · {messages.filter((m) => m.role === 'user').length}{' '}
                {messages.filter((m) => m.role === 'user').length === 1
                  ? 'Turn'
                  : 'Turns'}
              </span>
            </span>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] font-display text-[12.5px] font-semibold text-chalk-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-bright" />
              <span>New Mission</span>
            </button>
          )}

          <span
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] ${
              liveEngine === 'gemini-live'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                : 'bg-amber-glow/12 border border-amber-glow/30 text-amber-bright'
            }`}
            title={
              liveEngine === 'gemini-live'
                ? `Connected to live Gemini API (${liveModel || 'auto-failover'}) + SQLite WAL persistence`
                : 'Connected to NovaMind Backend + SQLite WAL persistence (add GEMINI_API_KEY in .env for live Gemini inference)'
            }
          >
            <Sparkles className="w-3 h-3" />
            <span>
              {liveEngine === 'gemini-live'
                ? 'Gemini AI Live · SQLite'
                : 'Backend Active · SQLite'}
            </span>
          </span>
        </div>
      </div>

      {/* SHARED COMPANY CONTEXT STRIP */}
      <div
        id="jarvis-shared-context-bar"
        className="px-5 sm:px-8 py-2 border-b border-white/[0.06] bg-white/[0.02] flex flex-wrap items-center justify-between gap-2.5 shrink-0"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Shared Context</span>
          </span>

          {isEditingObjective ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!objectiveDraft.trim() || isSavingObjective) return;
                setIsSavingObjective(true);
                await updateCompanyObjective(objectiveDraft);
                setIsSavingObjective(false);
                setIsEditingObjective(false);
              }}
              className="flex items-center gap-2 flex-1 min-w-0"
            >
              <input
                id="shared-context-input"
                type="text"
                value={objectiveDraft}
                onChange={(e) => setObjectiveDraft(e.target.value)}
                placeholder="Describe your startup objective for all 6 agents..."
                maxLength={1500}
                className="flex-1 min-w-0 px-3 py-1 rounded-lg bg-black/50 border border-amber-glow/40 font-body text-[12.5px] text-white focus:outline-none focus:border-amber-bright"
                autoFocus
              />
              <button
                type="submit"
                disabled={isSavingObjective || !objectiveDraft.trim()}
                className="px-3 py-1 rounded-lg bg-amber-glow/20 hover:bg-amber-glow/30 border border-amber-glow/45 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-amber-bright cursor-pointer shrink-0 disabled:opacity-50"
              >
                {isSavingObjective ? 'Syncing...' : 'Sync All 6'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setObjectiveDraft(companyObjective);
                  setIsEditingObjective(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] font-mono text-[10.5px] text-chalk-300 cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <p
                title={companyObjective}
                className="font-body text-[12.5px] text-chalk-200 truncate"
              >
                {companyObjective}
              </p>
              <button
                type="button"
                onClick={() => {
                  setObjectiveDraft(companyObjective);
                  setIsEditingObjective(true);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] font-mono text-[10px] font-medium text-chalk-300 hover:text-white transition-colors cursor-pointer shrink-0"
                title="Update the active startup objective across all 6 agents"
              >
                <Pencil className="w-2.5 h-2.5" />
                <span>Edit</span>
              </button>
            </div>
          )}
        </div>

        <span
          className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.08] font-mono text-[10px] uppercase tracking-[0.11em] text-chalk-300 shrink-0"
          title={
            displayedPeerNames.length > 0
              ? `Synced peers: ${displayedPeerNames.join(', ')}`
              : 'Active company objective is injected into every specialist prompt'
          }
        >
          {displayedPeerNames.length > 0
            ? `All 6 Synced · ${displayedPeerNames.length} Peer Brief${displayedPeerNames.length === 1 ? '' : 's'}`
            : 'Synced Across All 6 Agents'}
        </span>
      </div>

      {/* SPACIOUS SCROLLABLE CONVERSATION STREAM */}
      <div className="flex-1 overflow-y-auto px-5 sm:px-10 py-3 sm:py-4 space-y-6">
        {messages.length === 0 ? (
          /* WELCOMING JARVIS EMPTY STATE */
          <div className="max-w-[900px] mx-auto min-h-full flex flex-col items-center justify-center text-center py-1 space-y-4">
            <JarvisReactorCore
              size="lg"
              state={reactorState}
              accentHex={accent.hex}
              accentGlow={accent.glow}
            />

            <div className="space-y-2.5 max-w-3xl">
              <h2 className="font-display text-[26px] sm:text-[34px] font-extrabold text-white leading-[1.08] tracking-[-0.03em]">
                Ask <span style={{ color: accent.hex }}>{agent.shortName}.</span>{' '}
                Watch it execute.
              </h2>

              <div className="inline-flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-chalk-300">
                <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] text-chalk-100">
                  Think
                </span>
                <span className="text-chalk-500">·</span>
                <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] text-chalk-100">
                  Execute Live
                </span>
                <span className="text-chalk-500">·</span>
                <span className="px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.1] text-chalk-100">
                  Export Ready
                </span>
              </div>
            </div>

            {/* 3 Quick-Launch Interactive Spotlight Cards */}
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-3.5 text-left pt-1">
              {agent.quickPrompts.map((promptText, idx) => (
                <SpotlightCard
                  key={idx}
                  spotColor={accent.glow.replace('0.36', '0.24')}
                  className="rounded-2xl bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.1] hover:border-amber-glow/50"
                >
                  <button
                    type="button"
                    onClick={() => runMission(promptText)}
                    className="group w-full h-full p-4 flex flex-col justify-between gap-3 text-left cursor-pointer"
                  >
                    <div className="space-y-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md border font-mono text-[10px] font-semibold uppercase tracking-wider ${accent.pillClass}`}
                      >
                        Mission 0{idx + 1}
                      </span>
                      <p className="font-display text-[14px] font-semibold text-white leading-snug line-clamp-2">
                        {promptText}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-bright group-hover:translate-x-1 transition-transform">
                      <span>Launch</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </SpotlightCard>
              ))}
            </div>
          </div>
        ) : (
          /* ACTIVE MULTI-TURN CONVERSATION STREAM */
          <div className="max-w-[920px] mx-auto space-y-7 pb-4">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[82%] space-y-1.5">
                      <div className="flex items-center justify-end gap-2 font-mono text-[10.5px] uppercase tracking-wider text-chalk-400">
                        {msg.originLabel && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-glow/15 border border-amber-glow/40 text-amber-bright text-[10px] font-semibold">
                            <Sparkles className="w-3 h-3" />
                            <span>{msg.originLabel}</span>
                          </span>
                        )}
                        <span>Founder · {msg.timestamp}</span>
                      </div>
                      <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-amber-glow/24 via-[#241811] to-[#17110d] border border-amber-glow/45 px-5 py-3.5 font-body text-[16px] font-medium text-white leading-relaxed shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              }

              const activeStepIdx = msg.steps.findIndex(
                (s) => s.status === 'running'
              );
              const phaseBadge =
                msg.phase === 'thinking'
                  ? 'Thinking...'
                  : msg.phase === 'executing'
                    ? `Executing Step ${Math.max(1, activeStepIdx + 1)} of ${msg.steps.length
                    }`
                    : msg.phase === 'streaming'
                      ? 'Writing Brief...'
                      : 'Mission Complete';

              const showOutput =
                msg.phase === 'streaming' || msg.phase === 'done';

              return (
                <div key={msg.id} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-[#0b0c12] border border-white/[0.12] flex items-center justify-center">
                        <AgentMotif
                          agentId={agent.agentId}
                          size={26}
                          active={msg.phase !== 'done'}
                        />
                      </div>
                      <span className="font-display text-[15px] font-bold text-white">
                        {agent.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[10.5px] font-semibold uppercase tracking-wider ${msg.phase === 'done'
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                          : accent.pillClass
                          }`}
                      >
                        {msg.phase !== 'done' && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>{phaseBadge}</span>
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-chalk-400">
                      {msg.timestamp}
                    </span>
                  </div>

                  {/* 1. Expandable Thinking Block */}
                  <div className="rounded-2xl bg-white/[0.025] border border-white/[0.09] overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        updateAgentMessage(msg.id, (m) => ({
                          ...m,
                          showThinking: !m.showThinking,
                        }))
                      }
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-chalk-200">
                        <Brain
                          className={`w-4 h-4 ${msg.phase === 'thinking'
                            ? 'text-amber-bright animate-pulse'
                            : accent.textClass
                            }`}
                        />
                        <span>
                          {msg.phase === 'thinking'
                            ? 'Thinking & planning execution steps...'
                            : 'Thought Process · 3 reasoning steps'}
                        </span>
                      </span>
                      {msg.showThinking ? (
                        <ChevronUp className="w-4 h-4 text-chalk-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-chalk-400" />
                      )}
                    </button>

                    {msg.showThinking && (
                      <ul className="px-4 pb-4 pt-1 border-t border-white/[0.06] space-y-2">
                        {msg.thinkingSummary.map((line, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 font-body text-[14px] text-chalk-300 leading-relaxed"
                          >
                            <span
                              style={{ backgroundColor: accent.hex }}
                              className="w-1.5 h-1.5 rounded-full mt-2 shrink-0"
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* 2. Live Step-by-Step Progress Card */}
                  <div className="rounded-2xl bg-[#090a10] border border-white/[0.1] p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-chalk-300">
                          Live Execution Progress
                        </span>
                        <span
                          className={`font-display text-[14px] font-extrabold ${accent.textClass}`}
                        >
                          {msg.progressPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${msg.progressPercent}%`,
                            background:
                              msg.progressPercent === 100
                                ? 'linear-gradient(90deg, #10b981, #34d399)'
                                : `linear-gradient(90deg, #d97228, ${accent.hex})`,
                          }}
                        />
                      </div>
                    </div>

                    <ol className="space-y-2.5">
                      {msg.steps.map((st, idx) => {
                        const isDone = st.status === 'done';
                        const isStepRunning = st.status === 'running';

                        return (
                          <li
                            key={st.id}
                            className={`rounded-xl px-4 py-3 border flex items-start gap-3 transition-all ${isStepRunning
                              ? 'bg-white/[0.05] border-amber-glow/45'
                              : isDone
                                ? 'bg-emerald-500/[0.05] border-emerald-400/20'
                                : 'bg-white/[0.015] border-white/[0.06] opacity-60'
                              }`}
                          >
                            <div className="mt-0.5 shrink-0">
                              {isDone ? (
                                <span className="w-5 h-5 rounded-full bg-emerald-400/20 border border-emerald-400 flex items-center justify-center">
                                  <Check className="w-3 h-3 text-emerald-300 stroke-[2.8]" />
                                </span>
                              ) : isStepRunning ? (
                                <Loader2 className="w-5 h-5 text-amber-bright animate-spin" />
                              ) : (
                                <span className="w-5 h-5 rounded-full border border-white/20 flex items-center justify-center font-mono text-[10px] text-chalk-400">
                                  {idx + 1}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display text-[14.5px] font-bold text-white">
                                  {st.title}
                                </span>
                                <span
                                  className={`font-mono text-[10px] font-semibold uppercase tracking-wider shrink-0 ${isDone
                                    ? 'text-emerald-300'
                                    : isStepRunning
                                      ? 'text-amber-bright'
                                      : 'text-chalk-500'
                                    }`}
                                >
                                  {isDone
                                    ? 'Done'
                                    : isStepRunning
                                      ? 'Running'
                                      : 'Queued'}
                                </span>
                              </div>
                              <p className="font-body text-[13.5px] text-chalk-200 leading-snug mt-0.5">
                                {st.detail}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  {/* 3. Final Structured Executive Output */}
                  {showOutput && (
                    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.11] p-6 sm:p-7 space-y-5">
                      <div className="space-y-2.5">
                        <h3 className="font-display text-[21px] sm:text-[24px] font-extrabold text-white leading-snug">
                          {msg.finalAnswer.headline}
                        </h3>
                        <p className="font-body text-[16px] text-chalk-100 leading-[1.68]">
                          {msg.finalAnswer.summary.slice(0, msg.streamedLength)}
                          {msg.phase === 'streaming' && (
                            <span className="inline-block w-2 h-4 ml-1 bg-amber-bright animate-pulse align-middle" />
                          )}
                        </p>
                      </div>

                      {msg.phase === 'done' && (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {msg.finalAnswer.keyPoints.map((kp) => (
                              <div
                                key={kp.label}
                                className="rounded-xl bg-[#090a10] border border-white/[0.09] p-4 space-y-1.5"
                              >
                                <div
                                  className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${accent.textClass}`}
                                >
                                  {kp.label}
                                </div>
                                <p className="font-body text-[14.5px] text-chalk-100 leading-relaxed">
                                  {kp.text}
                                </p>
                              </div>
                            ))}
                          </div>

                          <div className="rounded-xl bg-amber-glow/10 border border-amber-glow/30 px-4 py-3 font-body text-[14.5px] text-chalk-100">
                            <span className="font-semibold text-amber-bright">
                              Recommended next step:{' '}
                            </span>
                            {msg.finalAnswer.nextStep}
                          </div>

                          <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] font-display text-[12.5px] font-semibold text-chalk-100 transition-colors cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-chalk-300" />
                                )}
                                <span>
                                  {copiedId === msg.id ? 'Copied' : 'Copy'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  downloadAnswerMarkdown(agent, msg)
                                }
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-glow/15 hover:bg-amber-glow text-amber-bright hover:text-graphite-950 border border-amber-glow/40 font-mono text-[11.5px] font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download .MD</span>
                              </button>

                              <button
                                type="button"
                                onClick={onOpenDeliverables}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1] font-display text-[12.5px] font-semibold text-chalk-200 hover:text-white transition-colors cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5 text-amber-bright" />
                                <span>View Deliverables</span>
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="font-mono text-[10.5px] uppercase tracking-wider text-chalk-400">
                              Follow up:
                            </span>
                            {msg.finalAnswer.followUps.map((fu) => (
                              <button
                                key={fu}
                                type="button"
                                disabled={isRunning}
                                onClick={() => runMission(fu)}
                                className="px-3.5 py-1.5 rounded-full bg-white/[0.045] hover:bg-amber-glow/18 border border-white/[0.11] hover:border-amber-glow/45 font-body text-[13px] font-medium text-chalk-100 hover:text-white transition-all cursor-pointer disabled:opacity-50"
                              >
                                {fu}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={scrollEndRef} />
          </div>
        )}
      </div>

      {/* BIG GENEROUS BOTTOM PROMPT COMPOSER DOCK */}
      <div className="px-5 sm:px-8 py-4 border-t border-white/[0.08] bg-[#08090d]/95 backdrop-blur-md shrink-0">
        <div className="max-w-[920px] mx-auto space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              stopVoiceRecognition();
              runMission(input);
            }}
            className="command-pill rounded-2xl p-2 transition-all"
          >
            <div className="flex items-end gap-2.5 pl-3 pr-1">
              <label htmlFor="jarvis-prompt-input" className="sr-only">
                Give {agent.name} a task
              </label>
              <textarea
                id="jarvis-prompt-input"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    stopVoiceRecognition();
                    runMission(input);
                  }
                }}
                placeholder={
                  isListening
                    ? voiceLang === 'hi-IN'
                      ? 'सुन रहा हूँ... हिंदी में बोलें (Listening in Hindi)...'
                      : 'Listening... speak your command in English or Hinglish...'
                    : `Ask ${agent.name} in English, Hindi, or Hinglish — e.g. “${agent.quickPrompts[0]}”`
                }
                className="flex-1 min-w-0 resize-none bg-transparent py-2 font-body text-[15.5px] sm:text-[16px] text-white placeholder:text-chalk-400 leading-snug focus:outline-none"
              />

              {speechSupported && !isRunning && (
                <div className="flex items-center gap-1.5 shrink-0 mb-0.5">
                  <button
                    id="jarvis-voice-lang-btn"
                    type="button"
                    onClick={() => {
                      stopVoiceRecognition();
                      setVoiceLang((prev) => (prev === 'en-IN' ? 'hi-IN' : 'en-IN'));
                    }}
                    title={
                      voiceLang === 'en-IN'
                        ? 'Voice language: English / Hinglish (en-IN). Click to switch to Hindi.'
                        : 'Voice language: Hindi (hi-IN). Click to switch to English / Hinglish.'
                    }
                    className="px-2.5 py-2.5 rounded-xl bg-white/[0.045] hover:bg-white/[0.1] border border-white/[0.1] font-mono text-[11px] font-semibold text-chalk-200 hover:text-white transition-colors cursor-pointer"
                  >
                    {voiceLang === 'en-IN' ? 'EN' : 'हिं'}
                  </button>

                  <button
                    id="jarvis-voice-mic-btn"
                    type="button"
                    onClick={toggleVoiceListening}
                    aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                    title={
                      isListening
                        ? 'Stop listening'
                        : `Talk to JARVIS (${voiceLang === 'en-IN' ? 'English / Hinglish' : 'Hindi'})`
                    }
                    className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border transition-all cursor-pointer ${
                      isListening
                        ? 'bg-rose-500/25 border-rose-400/70 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.45)] animate-pulse'
                        : 'bg-white/[0.05] hover:bg-amber-glow/15 border-white/[0.12] hover:border-amber-glow/45 text-chalk-200 hover:text-amber-bright'
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}

              {isRunning ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl shrink-0 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-display font-bold text-[13.5px] transition-all cursor-pointer mb-0.5"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl shrink-0 font-display font-bold text-[14px] transition-all mb-0.5 ${input.trim()
                    ? 'bg-gradient-to-b from-[#f7ac5c] to-[#d97228] hover:brightness-110 text-graphite-950 shadow-[0_6px_24px_rgba(242,156,80,0.45)] cursor-pointer'
                    : 'bg-white/[0.06] text-chalk-400 border border-white/[0.1] cursor-not-allowed'
                    }`}
                >
                  <span>Run Mission</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[10.5px] text-chalk-400">
            <span>
              {isListening ? (
                <span className="text-rose-300 font-semibold">
                  ● Listening ({voiceLang === 'hi-IN' ? 'Hindi hi-IN' : 'English / Hinglish en-IN'}) — speak now
                </span>
              ) : voiceHint ? (
                <span className="text-amber-bright">{voiceHint}</span>
              ) : (
                'Enter to run · Shift + Enter for new line · Tap mic to speak'
              )}
            </span>
            <span>
              {liveEngine === 'gemini-live'
                ? liveModel
                  ? `Gemini API (${liveModel}) · Persisted in SQLite`
                  : 'Gemini AI API · Persisted in SQLite'
                : 'REST API + SQLite WAL · Set GEMINI_API_KEY for live LLM'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
