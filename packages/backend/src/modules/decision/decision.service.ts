import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { notFound, withProjectAccess } from '../../middleware/error-handler.js';
import type { Decision, OpenIssue } from '@agent-hub/shared';

function pdb(projectId: string) { return getProjectDb(projectId); }

function rowToDecision(row: Record<string, unknown>): Decision {
  return { id: row.id as string, project_id: row.project_id as string, title: row.title as string, description: row.description as string, reason: row.reason as string, impact: row.impact as string, status: row.status as Decision['status'], created_at: row.created_at as string };
}

function rowToIssue(row: Record<string, unknown>): OpenIssue {
  return { id: row.id as string, project_id: row.project_id as string, title: row.title as string, description: row.description as string, severity: row.severity as OpenIssue['severity'], resolved: row.resolved as number, created_at: row.created_at as string };
}

export function listDecisions(projectId: string): Decision[] {
  withProjectAccess(projectId);
  return dbAll(pdb(projectId), 'SELECT * FROM decisions WHERE project_id = ? ORDER BY created_at DESC', [projectId]).map(rowToDecision);
}

export function createDecision(projectId: string, input: { title: string; description: string; reason?: string; impact?: string }): Decision {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const id = uuidv4(); const now = new Date().toISOString();
  dbRun(db, 'INSERT INTO decisions (id, project_id, title, description, reason, impact, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, projectId, input.title, input.description, input.reason || '', input.impact || '', now]);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM decisions WHERE id = ?', [id]) as unknown as Decision;
}

export function updateDecision(projectId: string, decisionId: string, input: Record<string, unknown>): Decision {
  const db = pdb(projectId);
  const existing = dbGet(db, 'SELECT * FROM decisions WHERE id = ? AND project_id = ?', [decisionId, projectId]);
  if (!existing) notFound('Decision');
  const updates: string[] = []; const values: unknown[] = [];
  if (input.status !== undefined) { updates.push('status = ?'); values.push(input.status); }
  if (input.title !== undefined) { updates.push('title = ?'); values.push(input.title); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (input.reason !== undefined) { updates.push('reason = ?'); values.push(input.reason); }
  if (input.impact !== undefined) { updates.push('impact = ?'); values.push(input.impact); }
  if (updates.length === 0) return rowToDecision(existing);
  values.push(decisionId);
  dbRun(db, `UPDATE decisions SET ${updates.join(', ')} WHERE id = ?`, values);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM decisions WHERE id = ?', [decisionId]) as unknown as Decision;
}

export function listIssues(projectId: string): OpenIssue[] {
  withProjectAccess(projectId);
  return dbAll(pdb(projectId), 'SELECT * FROM open_issues WHERE project_id = ? ORDER BY created_at DESC', [projectId]).map(rowToIssue);
}

export function listOpenIssues(projectId: string): OpenIssue[] {
  withProjectAccess(projectId);
  return dbAll(pdb(projectId), 'SELECT * FROM open_issues WHERE project_id = ? AND resolved = 0 ORDER BY severity ASC, created_at DESC', [projectId]).map(rowToIssue);
}

export function createIssue(projectId: string, input: { title: string; description?: string; severity?: string }): OpenIssue {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const id = uuidv4(); const now = new Date().toISOString();
  dbRun(db, 'INSERT INTO open_issues (id, project_id, title, description, severity, created_at) VALUES (?, ?, ?, ?, ?, ?)', [id, projectId, input.title, input.description || '', input.severity || 'medium', now]);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM open_issues WHERE id = ?', [id]) as unknown as OpenIssue;
}

export function updateIssue(projectId: string, issueId: string, input: Record<string, unknown>): OpenIssue {
  const db = pdb(projectId);
  const existing = dbGet(db, 'SELECT * FROM open_issues WHERE id = ? AND project_id = ?', [issueId, projectId]);
  if (!existing) notFound('OpenIssue');
  const updates: string[] = []; const values: unknown[] = [];
  if (input.resolved !== undefined) { updates.push('resolved = ?'); values.push(input.resolved ? 1 : 0); }
  if (input.title !== undefined) { updates.push('title = ?'); values.push(input.title); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (input.severity !== undefined) { updates.push('severity = ?'); values.push(input.severity); }
  if (updates.length === 0) return rowToIssue(existing);
  values.push(issueId);
  dbRun(db, `UPDATE open_issues SET ${updates.join(', ')} WHERE id = ?`, values);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM open_issues WHERE id = ?', [issueId]) as unknown as OpenIssue;
}
