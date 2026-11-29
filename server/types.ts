export type AgentId =
  | 'orchestrator'
  | 'researcher'
  | 'engineer'
  | 'marketing'
  | 'finance'
  | 'hr'
  | 'operations';

export const VALID_AGENT_IDS: readonly AgentId[] = [
  'orchestrator',
  'researcher',
  'engineer',
  'marketing',
  'finance',
  'hr',
  'operations',
] as const;

export function isValidServerAgentId(value: unknown): value is AgentId {
  return (
    typeof value === 'string' &&
    (VALID_AGENT_IDS as readonly string[]).includes(value)
  );
}

export interface DeliverableSection {
  heading: string;
  body: string;
}

export interface DeliverableRecord {
  id: string;
  agentId: AgentId;
  agentName: string;
  title: string;
  format: string;
  outputType?: string;
  updatedAt: string;
  summary: string;
  metricsTag?: string;
  isDemo?: boolean;
  sections: DeliverableSection[];
}

export type ApprovalDecision =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'revision_requested';

export interface ApprovalRecord {
  id: string;
  fromAgent: AgentId;
  title: string;
  summary: string;
  riskLevel: 'Low Risk' | 'Medium Risk' | 'High Impact';
  scopeDetails: string[];
  submittedAt: string;
  decision: ApprovalDecision;
  isDemo?: boolean;
}

export interface DelegationRecord {
  id: string;
  objective: string;
  routedTo: AgentId[];
  timestamp: string;
  outcome: string;
}

export interface JarvisStepPayload {
  id: string;
  title: string;
  detail: string;
  status: 'pending' | 'running' | 'done';
}

export interface JarvisFinalAnswerPayload {
  headline: string;
  summary: string;
  keyPoints: Array<{ label: string; text: string }>;
  nextStep: string;
  followUps: string[];
}

export interface JarvisPlanPayload {
  thinkingSummary: string[];
  steps: JarvisStepPayload[];
  finalAnswer: JarvisFinalAnswerPayload;
}

export type EngineMode = 'gemini-live' | 'local-fallback';

export interface BackendStateSnapshot {
  engine: EngineMode;
  model: string;
  activeObjective: string | null;
  deliverables: DeliverableRecord[];
  approvals: ApprovalRecord[];
  delegations: DelegationRecord[];
}
