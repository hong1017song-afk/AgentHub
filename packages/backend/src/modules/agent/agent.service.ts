import { v4 as uuidv4 } from 'uuid';
import { dbAllGlobal, dbGetGlobal, dbRunGlobal, dbAll, dbGet, dbRun, getProjectDb, getLoadedProjectDbIds, saveProjectToDisk } from '../../dal/database.js';
import { notFound, conflict } from '../../middleware/error-handler.js';
import type { Agent, AgentRun } from '@agent-hub/shared';

export interface AgentActivityStats {
  total_runs: number;
  last_active_at: string | null;
  project_count: number;
}

function rowToAgent(row: Record<string, unknown>): Agent {
  return {
    id: row.id as string, name: row.name as string, type: row.type as Agent['type'],
    description: row.description as string, created_at: row.created_at as string,
  };
}

export function getAgentActivityStats(): Record<string, AgentActivityStats> {
  const stats: Record<string, AgentActivityStats> = {};
  for (const pid of getLoadedProjectDbIds()) {
    try {
      const db = getProjectDb(pid);
      const rows = dbAll(db, 'SELECT agent_id, COUNT(*) as cnt, MAX(started_at) as last_at FROM agent_runs GROUP BY agent_id', []);
      for (const row of rows) {
        const aid = row.agent_id as string;
        if (!stats[aid]) stats[aid] = { total_runs: 0, last_active_at: null, project_count: 0 };
        stats[aid].total_runs += Number(row.cnt);
        stats[aid].project_count += 1;
        const lastAt = row.last_at as string | null;
        if (lastAt && (!stats[aid].last_active_at || lastAt > stats[aid].last_active_at!)) {
          stats[aid].last_active_at = lastAt;
        }
      }
    } catch { /* project db may not be loaded yet */ }
  }
  return stats;
}

export function listAgents(): Agent[] {
  return dbAllGlobal('SELECT * FROM agents ORDER BY created_at ASC').map(rowToAgent);
}

export function getAgent(id: string): Agent {
  const row = dbGetGlobal('SELECT * FROM agents WHERE id = ?', [id]);
  if (!row) notFound('Agent');
  return rowToAgent(row);
}

export function createAgent(input: { name: string; type: string; description?: string }): Agent {
  const existing = dbGetGlobal('SELECT id FROM agents WHERE name = ? AND type = ?', [input.name, input.type]);
  if (existing) conflict('Agent already registered');

  const id = uuidv4();
  dbRunGlobal('INSERT INTO agents (id, name, type, description, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, input.name, input.type, input.description || '', new Date().toISOString()]);
  return getAgent(id);
}

export function listAgentRuns(agentId: string, projectId?: string): AgentRun[] {
  getAgent(agentId);
  if (!projectId) return [];
  const pdb = getProjectDb(projectId);
  let sql = 'SELECT * FROM agent_runs WHERE agent_id = ? AND project_id = ?';
  const params: string[] = [agentId, projectId];
  sql += ' ORDER BY started_at DESC';
  return dbAll(pdb, sql, params) as unknown as AgentRun[];
}

export function createAgentRun(agentId: string, projectId: string, summary?: string): AgentRun {
  getAgent(agentId);
  const pdb = getProjectDb(projectId);
  const id = uuidv4();
  const now = new Date().toISOString();
  dbRun(pdb, 'INSERT INTO agent_runs (id, agent_id, project_id, status, summary, started_at) VALUES (?, ?, ?, \'started\', ?, ?)',
    [id, agentId, projectId, summary || '', now]);
  saveProjectToDisk(projectId);
  return dbGet(pdb, 'SELECT * FROM agent_runs WHERE id = ?', [id]) as unknown as AgentRun;
}

export function completeAgentRun(runId: string, projectId: string, status: 'completed' | 'failed' = 'completed', summary?: string): AgentRun {
  const pdb = getProjectDb(projectId);
  const run = dbGet(pdb, 'SELECT * FROM agent_runs WHERE id = ?', [runId]) as unknown as AgentRun | null;
  if (!run) notFound('AgentRun');

  const now = new Date().toISOString();
  dbRun(pdb, 'UPDATE agent_runs SET status = ?, ended_at = ?, summary = ? WHERE id = ?',
    [status, now, summary || run.summary, runId]);
  saveProjectToDisk(projectId);
  return dbGet(pdb, 'SELECT * FROM agent_runs WHERE id = ?', [runId]) as unknown as AgentRun;
}
