import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type {
  AgentId,
  ApprovalDecision,
  ApprovalRecord,
  DelegationRecord,
  DeliverableRecord,
} from './types.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'novamind.db');

let dbInstance: DatabaseSync | null = null;

function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS company_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS deliverables (
      id TEXT PRIMARY KEY,
      agent_id TEXT NOT NULL,
      agent_name TEXT NOT NULL,
      title TEXT NOT NULL,
      format TEXT NOT NULL,
      output_type TEXT,
      updated_at TEXT NOT NULL,
      summary TEXT NOT NULL,
      metrics_tag TEXT,
      sections_json TEXT NOT NULL,
      created_ms INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_deliverables_created
      ON deliverables(created_ms DESC);

    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      from_agent TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      risk_level TEXT NOT NULL,
      scope_details_json TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      decision TEXT NOT NULL,
      created_ms INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_approvals_created
      ON approvals(created_ms DESC);

    CREATE TABLE IF NOT EXISTS delegations (
      id TEXT PRIMARY KEY,
      objective TEXT NOT NULL,
      routed_to_json TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      outcome TEXT NOT NULL,
      created_ms INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_delegations_created
      ON delegations(created_ms DESC);

    CREATE TABLE IF NOT EXISTS jarvis_threads (
      agent_id TEXT PRIMARY KEY,
      messages_json TEXT NOT NULL,
      updated_ms INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS jarvis_interactions (
      agent_id TEXT PRIMARY KEY,
      interaction_id TEXT NOT NULL,
      updated_ms INTEGER NOT NULL
    );
  `);

  dbInstance = db;
  return db;
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setActiveObjective(objective: string): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO company_meta (key, value, updated_ms)
    VALUES ('active_objective', ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_ms = excluded.updated_ms
  `);
  stmt.run(objective, Date.now());
}

export function getActiveObjective(): string | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT value FROM company_meta WHERE key = 'active_objective'`)
    .get() as { value: string } | undefined;
  return row?.value ?? null;
}

export function saveDeliverable(doc: DeliverableRecord): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO deliverables (
      id, agent_id, agent_name, title, format, output_type,
      updated_at, summary, metrics_tag, sections_json, created_ms
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      updated_at = excluded.updated_at,
      summary = excluded.summary,
      sections_json = excluded.sections_json
  `);
  stmt.run(
    doc.id,
    doc.agentId,
    doc.agentName,
    doc.title,
    doc.format,
    doc.outputType ?? null,
    doc.updatedAt,
    doc.summary,
    doc.metricsTag ?? null,
    JSON.stringify(doc.sections),
    Date.now()
  );
}

export function listDeliverables(limit = 30): DeliverableRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, agent_id, agent_name, title, format, output_type, updated_at, summary, metrics_tag, sections_json
       FROM deliverables
       ORDER BY created_ms DESC
       LIMIT ?`
    )
    .all(limit) as Array<{
    id: string;
    agent_id: string;
    agent_name: string;
    title: string;
    format: string;
    output_type: string | null;
    updated_at: string;
    summary: string;
    metrics_tag: string | null;
    sections_json: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    agentId: r.agent_id as AgentId,
    agentName: r.agent_name,
    title: r.title,
    format: r.format,
    outputType: r.output_type ?? undefined,
    updatedAt: r.updated_at,
    summary: r.summary,
    metricsTag: r.metrics_tag ?? undefined,
    isDemo: false,
    sections: safeJsonParse(r.sections_json, []),
  }));
}

export interface PeerDeliverableSummary {
  agentId: AgentId;
  agentName: string;
  title: string;
  summary: string;
}

export function listPeerDeliverableSummaries(
  excludeAgentId: AgentId,
  limit = 4
): PeerDeliverableSummary[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT agent_id, agent_name, title, summary
       FROM deliverables
       WHERE agent_id != ?
       ORDER BY created_ms DESC
       LIMIT 30`
    )
    .all(excludeAgentId) as Array<{
    agent_id: string;
    agent_name: string;
    title: string;
    summary: string;
  }>;

  const seen = new Set<string>();
  const results: PeerDeliverableSummary[] = [];

  for (const r of rows) {
    if (seen.has(r.agent_id)) continue;
    seen.add(r.agent_id);
    results.push({
      agentId: r.agent_id as AgentId,
      agentName: r.agent_name,
      title: r.title.slice(0, 100),
      summary: r.summary.slice(0, 220),
    });
    if (results.length >= limit) break;
  }

  return results;
}

export function saveApproval(item: ApprovalRecord): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO approvals (
      id, from_agent, title, summary, risk_level,
      scope_details_json, submitted_at, decision, created_ms
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      decision = excluded.decision
  `);
  stmt.run(
    item.id,
    item.fromAgent,
    item.title,
    item.summary,
    item.riskLevel,
    JSON.stringify(item.scopeDetails),
    item.submittedAt,
    item.decision,
    Date.now()
  );
}

export function updateApprovalDecision(
  id: string,
  decision: ApprovalDecision
): boolean {
  const db = getDb();
  const result = db
    .prepare(`UPDATE approvals SET decision = ? WHERE id = ?`)
    .run(decision, id);
  return Number(result.changes) > 0;
}

export function listApprovals(limit = 25): ApprovalRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, from_agent, title, summary, risk_level, scope_details_json, submitted_at, decision
       FROM approvals
       ORDER BY created_ms DESC
       LIMIT ?`
    )
    .all(limit) as Array<{
    id: string;
    from_agent: string;
    title: string;
    summary: string;
    risk_level: string;
    scope_details_json: string;
    submitted_at: string;
    decision: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    fromAgent: r.from_agent as AgentId,
    title: r.title,
    summary: r.summary,
    riskLevel: r.risk_level as ApprovalRecord['riskLevel'],
    scopeDetails: safeJsonParse(r.scope_details_json, []),
    submittedAt: r.submitted_at,
    decision: r.decision as ApprovalDecision,
    isDemo: false,
  }));
}

export function saveDelegation(entry: DelegationRecord): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO delegations (id, objective, routed_to_json, timestamp, outcome, created_ms)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  stmt.run(
    entry.id,
    entry.objective,
    JSON.stringify(entry.routedTo),
    entry.timestamp,
    entry.outcome,
    Date.now()
  );
}

export function listDelegations(limit = 20): DelegationRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, objective, routed_to_json, timestamp, outcome
       FROM delegations
       ORDER BY created_ms DESC
       LIMIT ?`
    )
    .all(limit) as Array<{
    id: string;
    objective: string;
    routed_to_json: string;
    timestamp: string;
    outcome: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    objective: r.objective,
    routedTo: safeJsonParse(r.routed_to_json, []),
    timestamp: r.timestamp,
    outcome: r.outcome,
  }));
}

export function getJarvisThread(agentId: AgentId): unknown[] {
  const db = getDb();
  const row = db
    .prepare(`SELECT messages_json FROM jarvis_threads WHERE agent_id = ?`)
    .get(agentId) as { messages_json: string } | undefined;
  if (!row) return [];
  return safeJsonParse<unknown[]>(row.messages_json, []);
}

export function saveJarvisThread(agentId: AgentId, messages: unknown[]): void {
  const db = getDb();
  const trimmed = messages.slice(-30);
  const stmt = db.prepare(`
    INSERT INTO jarvis_threads (agent_id, messages_json, updated_ms)
    VALUES (?, ?, ?)
    ON CONFLICT(agent_id) DO UPDATE SET
      messages_json = excluded.messages_json,
      updated_ms = excluded.updated_ms
  `);
  stmt.run(agentId, JSON.stringify(trimmed), Date.now());
}

export function getLastInteractionId(agentId: AgentId): string | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT interaction_id FROM jarvis_interactions WHERE agent_id = ?`)
    .get(agentId) as { interaction_id: string } | undefined;
  return row?.interaction_id ?? null;
}

export function saveLastInteractionId(agentId: AgentId, interactionId: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO jarvis_interactions (agent_id, interaction_id, updated_ms) VALUES (?, ?, ?)
     ON CONFLICT(agent_id) DO UPDATE SET interaction_id = excluded.interaction_id, updated_ms = excluded.updated_ms`
  ).run(agentId, interactionId, Date.now());
}

export function clearLastInteractionId(agentId: AgentId): void {
  const db = getDb();
  db.prepare(`DELETE FROM jarvis_interactions WHERE agent_id = ?`).run(agentId);
}

export function clearJarvisThread(agentId: AgentId): void {
  const db = getDb();
  db.prepare(`DELETE FROM jarvis_threads WHERE agent_id = ?`).run(agentId);
  clearLastInteractionId(agentId);
}

export function getDbCounts(): {
  deliverables: number;
  approvals: number;
  delegations: number;
  threads: number;
} {
  const db = getDb();
  const count = (table: string) => {
    const r = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get() as {
      c: number;
    };
    return Number(r.c);
  };
  return {
    deliverables: count('deliverables'),
    approvals: count('approvals'),
    delegations: count('delegations'),
    threads: count('jarvis_threads'),
  };
}

export function resetAllPersistedData(): void {
  const db = getDb();
  db.exec(`
    DELETE FROM company_meta;
    DELETE FROM deliverables;
    DELETE FROM approvals;
    DELETE FROM delegations;
    DELETE FROM jarvis_threads;
    DELETE FROM jarvis_interactions;
  `);
}
