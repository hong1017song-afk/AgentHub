import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { notFound, withProjectAccess } from '../../middleware/error-handler.js';
import { createAgentRun, completeAgentRun } from '../agent/agent.service.js';
import type { ProjectModule, FileChange, AgentRun } from '@agent-hub/shared';

function rowToModule(row: Record<string, unknown>): ProjectModule {
  return {
    id: row.id as string, project_id: row.project_id as string,
    name: row.name as string, type: row.type as ProjectModule['type'],
    description: row.description as string,
    inputs: JSON.parse(row.inputs as string), outputs: JSON.parse(row.outputs as string),
    dependencies: JSON.parse(row.dependencies as string), directories: JSON.parse(row.directories as string),
    created_at: row.created_at as string, updated_at: row.updated_at as string,
  };
}

export function listModules(projectId: string): ProjectModule[] {
  withProjectAccess(projectId);
  return dbAll(getProjectDb(projectId), 'SELECT * FROM project_modules WHERE project_id = ? ORDER BY created_at ASC', [projectId]).map(rowToModule);
}

export function getModule(projectId: string, moduleId: string): ProjectModule {
  const row = dbGet(getProjectDb(projectId), 'SELECT * FROM project_modules WHERE id = ? AND project_id = ?', [moduleId, projectId]);
  if (!row) notFound('ProjectModule');
  return rowToModule(row);
}

export function createModule(projectId: string, input: Record<string, unknown>): ProjectModule {
  withProjectAccess(projectId);
  const db = getProjectDb(projectId);
  const id = uuidv4();
  const now = new Date().toISOString();
  dbRun(db, `INSERT INTO project_modules (id, project_id, name, type, description, inputs, outputs, dependencies, directories, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, projectId, input.name as string, input.type as string, (input.description as string) || '',
      JSON.stringify((input.inputs as string[]) || []), JSON.stringify((input.outputs as string[]) || []),
      JSON.stringify((input.dependencies as string[]) || []), JSON.stringify((input.directories as string[]) || []), now, now]);
  saveProjectToDisk(projectId);
  return getModule(projectId, id);
}

export function updateModule(projectId: string, moduleId: string, input: Record<string, unknown>): ProjectModule {
  const db = getProjectDb(projectId);
  getModule(projectId, moduleId);

  const updates: string[] = [];
  const values: unknown[] = [];
  if (input.name !== undefined) { updates.push('name = ?'); values.push(input.name); }
  if (input.type !== undefined) { updates.push('type = ?'); values.push(input.type); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (input.inputs !== undefined) { updates.push('inputs = ?'); values.push(JSON.stringify(input.inputs)); }
  if (input.outputs !== undefined) { updates.push('outputs = ?'); values.push(JSON.stringify(input.outputs)); }
  if (input.dependencies !== undefined) { updates.push('dependencies = ?'); values.push(JSON.stringify(input.dependencies)); }
  if (input.directories !== undefined) { updates.push('directories = ?'); values.push(JSON.stringify(input.directories)); }

  if (updates.length === 0) return getModule(projectId, moduleId);
  updates.push('updated_at = ?');
  values.push(new Date().toISOString());
  values.push(moduleId);
  dbRun(db, `UPDATE project_modules SET ${updates.join(', ')} WHERE id = ?`, values);
  saveProjectToDisk(projectId);
  return getModule(projectId, moduleId);
}

export function writeFileChanges(projectId: string, input: {
  agent_id: string; changes: { file_path: string; change_type: string; module_id?: string; description?: string }[];
  summary?: string;
  new_api_contracts?: { name: string; method: string; path: string; request_schema?: Record<string, unknown>; response_schema?: Record<string, unknown>; error_codes?: string[]; caller?: string }[];
  modified_api_contracts?: Record<string, unknown>[];
  technical_decisions?: { title: string; reason: string; impact?: string }[];
  open_issues?: { title: string; description: string; severity: string }[];
  next_agent_must_know?: string;
}): { run: AgentRun; changes: FileChange[]; contracts_created: number; decisions_created: number; issues_created: number } {
  withProjectAccess(projectId);
  const db = getProjectDb(projectId);

  let run: AgentRun;
  let fileChanges: FileChange[];
  let contractsCreated = 0;
  let decisionsCreated = 0;
  let issuesCreated = 0;

  const now = new Date().toISOString();

  run = createAgentRun(input.agent_id, projectId, input.summary);

  fileChanges = [];
  for (const c of input.changes) {
    const cid = uuidv4();
    dbRun(db, `INSERT INTO file_changes (id, run_id, project_id, module_id, file_path, change_type, description, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [cid, run.id, projectId, c.module_id || null, c.file_path, c.change_type, c.description || '', now]);
    fileChanges.push({
      id: cid, run_id: run.id, project_id: projectId, module_id: c.module_id || null,
      file_path: c.file_path, change_type: c.change_type as FileChange['change_type'],
      description: c.description || '', created_at: now,
    });
  }

  if (input.new_api_contracts && input.new_api_contracts.length > 0) {
    for (const c of input.new_api_contracts) {
      dbRun(db, `INSERT INTO api_contracts (id, project_id, name, method, path, request_schema, response_schema, error_codes, caller, version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [uuidv4(), projectId, c.name, c.method, c.path, JSON.stringify(c.request_schema || {}), JSON.stringify(c.response_schema || {}), JSON.stringify(c.error_codes || []), c.caller || '', now, now]);
      contractsCreated++;
    }
  }

  if (input.technical_decisions && input.technical_decisions.length > 0) {
    for (const d of input.technical_decisions) {
      dbRun(db, `INSERT INTO decisions (id, project_id, title, description, reason, impact, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), projectId, d.title, d.title, d.reason, d.impact || '', now]);
      decisionsCreated++;
    }
  }

  if (input.open_issues && input.open_issues.length > 0) {
    for (const i of input.open_issues) {
      dbRun(db, `INSERT INTO open_issues (id, project_id, title, description, severity, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [uuidv4(), projectId, i.title, i.description || '', i.severity || 'medium', now]);
      issuesCreated++;
    }
  }

  saveProjectToDisk(projectId);
  completeAgentRun(run.id, projectId, 'completed', input.summary);
  saveProjectToDisk(projectId);

  return {
    run: { ...run, status: 'completed', ended_at: now },
    changes: fileChanges,
    contracts_created: contractsCreated,
    decisions_created: decisionsCreated,
    issues_created: issuesCreated,
  };
}
