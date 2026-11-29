import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  executeSpecialistMission,
  getEngineInfo,
  orchestrateCompanyObjective,
  type ChatHistoryTurn,
} from './aiEngine.ts';
import {
  clearJarvisThread,
  getActiveObjective,
  getDbCounts,
  getJarvisThread,
  getLastInteractionId,
  listApprovals,
  listDelegations,
  listDeliverables,
  listPeerDeliverableSummaries,
  resetAllPersistedData,
  saveApproval,
  saveDelegation,
  saveDeliverable,
  saveJarvisThread,
  saveLastInteractionId,
  setActiveObjective,
  updateApprovalDecision,
} from './db.ts';
import {
  isValidServerAgentId,
  type ApprovalDecision,
  type ApprovalRecord,
  type BackendStateSnapshot,
} from './types.ts';

const MAX_BODY_BYTES = 512 * 1024; // 512 KB

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown
): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        reject(new Error('Request payload exceeds 512 KB limit'));
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({} as T);
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw) as T);
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function isValidDecision(val: unknown): val is ApprovalDecision {
  return (
    val === 'pending' ||
    val === 'approved' ||
    val === 'rejected' ||
    val === 'revision_requested'
  );
}

/**
 * Handles any HTTP request starting with `/api/`.
 * Returns `true` if the route matched `/api/*`, `false` otherwise.
 */
export async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<boolean> {
  const rawUrl = req.url ?? '/';
  if (!rawUrl.startsWith('/api/') && rawUrl !== '/api') {
    return false;
  }

  const parsedUrl = new URL(rawUrl, 'http://localhost');
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/api';
  const method = (req.method ?? 'GET').toUpperCase();

  try {
    // 1. GET /api/health
    if (method === 'GET' && pathname === '/api/health') {
      const info = getEngineInfo();
      sendJson(res, 200, {
        ok: true,
        ...info,
        db: 'sqlite-wal',
        counts: getDbCounts(),
        timestamp: new Date().toISOString(),
      });
      return true;
    }

    // 2. GET /api/state
    if (method === 'GET' && pathname === '/api/state') {
      const info = getEngineInfo();
      const state: BackendStateSnapshot = {
        engine: info.engine,
        model: info.model,
        activeObjective: getActiveObjective(),
        deliverables: listDeliverables(30),
        approvals: listApprovals(25),
        delegations: listDelegations(20),
      };
      sendJson(res, 200, { ok: true, state });
      return true;
    }

    // 3. POST /api/orchestrate
    if (method === 'POST' && pathname === '/api/orchestrate') {
      const body = await readJsonBody<{ objective?: unknown }>(req);
      const objective =
        typeof body.objective === 'string' ? body.objective.trim() : '';

      if (!objective) {
        sendJson(res, 400, {
          ok: false,
          error: 'A non-empty `objective` string is required.',
        });
        return true;
      }
      if (objective.length > 1500) {
        sendJson(res, 400, {
          ok: false,
          error: 'Objective must be 1500 characters or fewer.',
        });
        return true;
      }

      setActiveObjective(objective);
      const result = await orchestrateCompanyObjective(objective);
      saveDelegation(result.delegation);
      saveDeliverable(result.deliverable);
      saveApproval(result.approval);

      sendJson(res, 200, {
        ok: true,
        ...result,
      });
      return true;
    }

    // 4. POST /api/jarvis/execute
    if (method === 'POST' && pathname === '/api/jarvis/execute') {
      const body = await readJsonBody<{
        agentId?: unknown;
        prompt?: unknown;
        history?: unknown;
      }>(req);

      if (!isValidServerAgentId(body.agentId)) {
        sendJson(res, 400, {
          ok: false,
          error: 'Invalid or missing `agentId`.',
        });
        return true;
      }

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt) {
        sendJson(res, 400, {
          ok: false,
          error: 'A non-empty `prompt` string is required.',
        });
        return true;
      }
      if (prompt.length > 2000) {
        sendJson(res, 400, {
          ok: false,
          error: 'Prompt must be 2000 characters or fewer.',
        });
        return true;
      }

      const history: ChatHistoryTurn[] = Array.isArray(body.history)
        ? body.history
            .filter(
              (item): item is { role: 'user' | 'assistant'; content: string } =>
                Boolean(item) &&
                typeof item === 'object' &&
                ((item as { role?: unknown }).role === 'user' ||
                  (item as { role?: unknown }).role === 'assistant') &&
                typeof (item as { content?: unknown }).content === 'string'
            )
            .slice(-8)
            .map((item) => ({
              role: item.role,
              content: item.content.trim().slice(0, 1200),
            }))
        : [];

      const activeObjective = getActiveObjective();
      const previousInteractionId =
        history.length > 0 ? getLastInteractionId(body.agentId) : null;
      const peerBriefs = listPeerDeliverableSummaries(body.agentId, 4);

      const result = await executeSpecialistMission(body.agentId, prompt, {
        history,
        activeObjective,
        previousInteractionId,
        peerBriefs,
      });

      if (result.interactionId) {
        saveLastInteractionId(body.agentId, result.interactionId);
      }

      if (!result.isGreeting) {
        saveDeliverable(result.deliverable);
      }

      sendJson(res, 200, {
        ok: true,
        ...result,
      });
      return true;
    }

    // 5. GET / PUT / DELETE /api/jarvis/thread
    if (pathname === '/api/jarvis/thread') {
      if (method === 'GET') {
        const qAgent = parsedUrl.searchParams.get('agentId');
        if (!isValidServerAgentId(qAgent)) {
          sendJson(res, 400, { ok: false, error: 'Invalid `agentId` query.' });
          return true;
        }
        const messages = getJarvisThread(qAgent);
        sendJson(res, 200, { ok: true, agentId: qAgent, messages });
        return true;
      }

      if (method === 'PUT') {
        const body = await readJsonBody<{
          agentId?: unknown;
          messages?: unknown;
        }>(req);
        if (!isValidServerAgentId(body.agentId) || !Array.isArray(body.messages)) {
          sendJson(res, 400, {
            ok: false,
            error: 'Valid `agentId` and `messages` array are required.',
          });
          return true;
        }
        saveJarvisThread(body.agentId, body.messages);
        sendJson(res, 200, { ok: true });
        return true;
      }

      if (method === 'DELETE') {
        const qAgent = parsedUrl.searchParams.get('agentId');
        if (!isValidServerAgentId(qAgent)) {
          sendJson(res, 400, { ok: false, error: 'Invalid `agentId` query.' });
          return true;
        }
        clearJarvisThread(qAgent);
        sendJson(res, 200, { ok: true });
        return true;
      }
    }

    // 6. POST /api/approvals/decision
    if (method === 'POST' && pathname === '/api/approvals/decision') {
      const body = await readJsonBody<{
        id?: unknown;
        decision?: unknown;
        fallbackItem?: Partial<ApprovalRecord>;
      }>(req);

      const id = typeof body.id === 'string' ? body.id.trim() : '';
      if (!id || !isValidDecision(body.decision)) {
        sendJson(res, 400, {
          ok: false,
          error: 'Valid `id` and `decision` are required.',
        });
        return true;
      }

      const updated = updateApprovalDecision(id, body.decision);
      // If deciding on a seed/baseline UI approval not yet in SQLite, upsert it
      if (!updated && body.fallbackItem && isValidServerAgentId(body.fallbackItem.fromAgent)) {
        saveApproval({
          id,
          fromAgent: body.fallbackItem.fromAgent,
          title: String(body.fallbackItem.title ?? 'Workspace Approval'),
          summary: String(body.fallbackItem.summary ?? ''),
          riskLevel:
            body.fallbackItem.riskLevel === 'High Impact' ||
            body.fallbackItem.riskLevel === 'Medium Risk'
              ? body.fallbackItem.riskLevel
              : 'Low Risk',
          scopeDetails: Array.isArray(body.fallbackItem.scopeDetails)
            ? body.fallbackItem.scopeDetails.map(String)
            : [],
          submittedAt: String(body.fallbackItem.submittedAt ?? 'Just now'),
          decision: body.decision,
          isDemo: false,
        });
      }

      sendJson(res, 200, { ok: true, id, decision: body.decision });
      return true;
    }

    // 7. GET / PUT /api/company-context
    if (pathname === '/api/company-context') {
      if (method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          activeObjective: getActiveObjective(),
          syncedDeliverables: listDeliverables(30).length,
        });
        return true;
      }

      if (method === 'PUT') {
        const body = await readJsonBody<{ objective?: unknown }>(req);
        const objective =
          typeof body.objective === 'string' ? body.objective.trim() : '';

        if (!objective) {
          sendJson(res, 400, {
            ok: false,
            error: 'A non-empty `objective` string is required.',
          });
          return true;
        }
        if (objective.length > 1500) {
          sendJson(res, 400, {
            ok: false,
            error: 'Objective must be 1500 characters or fewer.',
          });
          return true;
        }

        setActiveObjective(objective);
        sendJson(res, 200, {
          ok: true,
          activeObjective: objective,
        });
        return true;
      }
    }

    // 8. POST /api/reset
    if (method === 'POST' && pathname === '/api/reset') {
      resetAllPersistedData();
      sendJson(res, 200, { ok: true });
      return true;
    }

    sendJson(res, 404, {
      ok: false,
      error: `Unknown API endpoint: ${method} ${pathname}`,
    });
    return true;
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Internal server error';
    const status = message.includes('Invalid JSON') || message.includes('512 KB') ? 400 : 500;
    sendJson(res, status, { ok: false, error: message });
    return true;
  }
}
