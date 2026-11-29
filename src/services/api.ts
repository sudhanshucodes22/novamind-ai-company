import type {
  AgentId,
  ApprovalItem,
  DeliverableArtifact,
  OrchestratorWorkspaceData,
} from '../data/agents';

export type BackendEngineMode = 'gemini-live' | 'local-fallback';

export interface BackendHealthResponse {
  ok: boolean;
  engine: BackendEngineMode;
  model: string;
  hasApiKey: boolean;
  db: string;
  counts: {
    deliverables: number;
    approvals: number;
    delegations: number;
    threads: number;
  };
}

export interface BackendStateResponse {
  ok: boolean;
  state: {
    engine: BackendEngineMode;
    model: string;
    activeObjective: string | null;
    deliverables: DeliverableArtifact[];
    approvals: ApprovalItem[];
    delegations: OrchestratorWorkspaceData['delegationHistory'];
  };
}

export interface ApiJarvisPlan {
  thinkingSummary: string[];
  steps: Array<{
    id: string;
    title: string;
    detail: string;
    status: 'pending' | 'running' | 'done';
  }>;
  finalAnswer: {
    headline: string;
    summary: string;
    keyPoints: Array<{ label: string; text: string }>;
    nextStep: string;
    followUps: string[];
  };
}

export interface JarvisHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface JarvisExecuteResponse {
  ok: boolean;
  plan: ApiJarvisPlan;
  deliverable: DeliverableArtifact;
  isGreeting?: boolean;
  engine: BackendEngineMode;
  model: string;
  interactionId?: string | null;
  memoryTurns?: number;
  sharedContext?: {
    activeObjective: string | null;
    syncedPeers: string[];
  };
}

export interface OrchestrateResponse {
  ok: boolean;
  routedSpecialists: AgentId[];
  delegation: OrchestratorWorkspaceData['delegationHistory'][number];
  deliverable: DeliverableArtifact;
  approval: ApprovalItem;
  engine: BackendEngineMode;
  model: string;
}

export async function fetchBackendHealth(): Promise<BackendHealthResponse | null> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return null;
    return (await res.json()) as BackendHealthResponse;
  } catch {
    return null;
  }
}

export async function fetchBackendState(): Promise<BackendStateResponse['state'] | null> {
  try {
    const res = await fetch('/api/state');
    if (!res.ok) return null;
    const data = (await res.json()) as BackendStateResponse;
    return data.ok ? data.state : null;
  } catch {
    return null;
  }
}

export async function postOrchestrateObjective(
  objective: string
): Promise<OrchestrateResponse | null> {
  try {
    const res = await fetch('/api/orchestrate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ objective }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as OrchestrateResponse;
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function postJarvisExecute(
  agentId: AgentId,
  prompt: string,
  options?: { history?: JarvisHistoryTurn[]; signal?: AbortSignal }
): Promise<JarvisExecuteResponse | null> {
  try {
    const res = await fetch('/api/jarvis/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId,
        prompt,
        history: options?.history,
      }),
      signal: options?.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as JarvisExecuteResponse;
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchJarvisThread<T>(agentId: AgentId): Promise<T[] | null> {
  try {
    const res = await fetch(
      `/api/jarvis/thread?agentId=${encodeURIComponent(agentId)}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { ok: boolean; messages?: T[] };
    return data.ok && Array.isArray(data.messages) ? data.messages : null;
  } catch {
    return null;
  }
}

export async function putJarvisThread(
  agentId: AgentId,
  messages: unknown[]
): Promise<void> {
  try {
    await fetch('/api/jarvis/thread', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentId, messages }),
    });
  } catch {
    // Non-blocking background persistence
  }
}

export async function deleteJarvisThread(agentId: AgentId): Promise<void> {
  try {
    await fetch(`/api/jarvis/thread?agentId=${encodeURIComponent(agentId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Non-blocking background persistence
  }
}

export async function putCompanyContext(
  objective: string
): Promise<string | null> {
  try {
    const res = await fetch('/api/company-context', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ objective }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok: boolean;
      activeObjective?: string;
    };
    return data.ok && data.activeObjective ? data.activeObjective : null;
  } catch {
    return null;
  }
}

export async function postResetBackend(): Promise<boolean> {
  try {
    const res = await fetch('/api/reset', { method: 'POST' });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function postApprovalDecision(
  id: string,
  decision: 'approved' | 'rejected' | 'revision_requested',
  fallbackItem?: ApprovalItem
): Promise<void> {
  try {
    await fetch('/api/approvals/decision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, decision, fallbackItem }),
    });
  } catch {
    // Non-blocking background persistence
  }
}
