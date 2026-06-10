import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { notFound, withProjectAccess } from '../../middleware/error-handler.js';
import type { ApiContract } from '@agent-hub/shared';

function rowToContract(row: Record<string, unknown>): ApiContract {
  return {
    id: row.id as string, project_id: row.project_id as string, name: row.name as string,
    method: row.method as ApiContract['method'], path: row.path as string,
    request_schema: JSON.parse(row.request_schema as string), response_schema: JSON.parse(row.response_schema as string),
    error_codes: JSON.parse(row.error_codes as string), caller: row.caller as string,
    version: row.version as number, created_at: row.created_at as string, updated_at: row.updated_at as string,
  };
}

function pdb(projectId: string) { return getProjectDb(projectId); }

export function listContracts(projectId: string): ApiContract[] {
  withProjectAccess(projectId);
  return dbAll(pdb(projectId), 'SELECT * FROM api_contracts WHERE project_id = ? ORDER BY path ASC', [projectId]).map(rowToContract);
}

export function getContract(projectId: string, contractId: string): ApiContract {
  const row = dbGet(pdb(projectId), 'SELECT * FROM api_contracts WHERE id = ? AND project_id = ?', [contractId, projectId]);
  if (!row) notFound('ApiContract');
  return rowToContract(row);
}

export function createContract(projectId: string, input: {
  name: string; method: string; path: string;
  request_schema?: Record<string, unknown>; response_schema?: Record<string, unknown>;
  error_codes?: string[]; caller?: string;
}): ApiContract {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const id = uuidv4();
  const now = new Date().toISOString();
  dbRun(db, `INSERT INTO api_contracts (id, project_id, name, method, path, request_schema, response_schema, error_codes, caller, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    [id, projectId, input.name, input.method, input.path, JSON.stringify(input.request_schema || {}), JSON.stringify(input.response_schema || {}), JSON.stringify(input.error_codes || []), input.caller || '', now, now]);
  saveProjectToDisk(projectId);
  return getContract(projectId, id);
}

export function updateContract(projectId: string, contractId: string, input: Record<string, unknown>): ApiContract {
  const db = pdb(projectId);
  const existing = getContract(projectId, contractId);
  const updates: string[] = [];
  const values: unknown[] = [];
  if (input.name !== undefined) { updates.push('name = ?'); values.push(input.name); }
  if (input.method !== undefined) { updates.push('method = ?'); values.push(input.method); }
  if (input.path !== undefined) { updates.push('path = ?'); values.push(input.path); }
  if (input.request_schema !== undefined) { updates.push('request_schema = ?'); values.push(JSON.stringify(input.request_schema)); }
  if (input.response_schema !== undefined) { updates.push('response_schema = ?'); values.push(JSON.stringify(input.response_schema)); }
  if (input.error_codes !== undefined) { updates.push('error_codes = ?'); values.push(JSON.stringify(input.error_codes)); }
  if (input.caller !== undefined) { updates.push('caller = ?'); values.push(input.caller); }
  if (updates.length === 0) return existing;
  updates.push('version = ?'); updates.push('updated_at = ?');
  values.push(existing.version + 1); values.push(new Date().toISOString()); values.push(contractId);
  dbRun(db, `UPDATE api_contracts SET ${updates.join(', ')} WHERE id = ?`, values);
  saveProjectToDisk(projectId);
  return getContract(projectId, contractId);
}

export function deleteContract(projectId: string, contractId: string): boolean {
  getContract(projectId, contractId);
  dbRun(pdb(projectId), 'DELETE FROM api_contracts WHERE id = ? AND project_id = ?', [contractId, projectId]);
  saveProjectToDisk(projectId);
  return true;
}

export function importContracts(projectId: string, contracts: Record<string, unknown>[]): { imported: number; contracts: ApiContract[] } {
  const result: ApiContract[] = [];
  for (const c of contracts) result.push(createContract(projectId, c as Parameters<typeof createContract>[1]));
  return { imported: result.length, contracts: result };
}

export function exportContracts(projectId: string): ApiContract[] { return listContracts(projectId); }
