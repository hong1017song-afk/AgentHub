import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, createProjectDb, deleteProjectDb, dbAllGlobal, dbGetGlobal, dbRunGlobal, dbAll, dbGet } from '../../dal/database.js';
import { notFound, conflict } from '../../middleware/error-handler.js';
import type { Project } from '@agent-hub/shared';

function rowToProject(row: Record<string, unknown>): Project {
  return {
    id: row.id as string, name: row.name as string, description: row.description as string,
    tech_stack: JSON.parse(row.tech_stack as string), status: row.status as 'active' | 'archived',
    created_at: row.created_at as string, updated_at: row.updated_at as string,
  };
}

export function listProjects(status?: string): Project[] {
  const rows = status
    ? dbAllGlobal('SELECT * FROM projects WHERE status = ? ORDER BY updated_at DESC', [status])
    : dbAllGlobal('SELECT * FROM projects ORDER BY updated_at DESC');
  return rows.map(rowToProject);
}

export function getProject(id: string): Project {
  const row = dbGetGlobal('SELECT * FROM projects WHERE id = ?', [id]);
  if (!row) notFound('Project');
  return rowToProject(row);
}

export function getProjectContext(id: string) {
  const project = getProject(id);
  const pdb = getProjectDb(id);

  const modules = dbAll(pdb, 'SELECT * FROM project_modules WHERE project_id = ? ORDER BY created_at ASC', [id]);
  const recentChanges = dbAll(pdb, `SELECT fc.* FROM file_changes fc JOIN agent_runs ar ON fc.run_id = ar.id WHERE fc.project_id = ? ORDER BY fc.created_at DESC LIMIT 50`, [id]);

  const taskPhaseRow = dbGet(pdb, 'SELECT MAX(phase) as max_phase FROM tasks WHERE project_id = ? AND status != ?', [id, 'cancelled']);
  const currentPhase = (taskPhaseRow?.max_phase as number) || 1;

  const apiContracts = dbAll(pdb, 'SELECT * FROM api_contracts WHERE project_id = ? ORDER BY path ASC', [id]).map((c) => ({
    ...c,
    request_schema: JSON.parse(c.request_schema as string),
    response_schema: JSON.parse(c.response_schema as string),
    error_codes: JSON.parse(c.error_codes as string),
  }));

  const entities = dbAll(pdb, 'SELECT * FROM entity_models WHERE project_id = ? ORDER BY name ASC', [id]).map((e) => ({
    ...e,
    fields: dbAll(pdb, 'SELECT * FROM field_definitions WHERE entity_id = ? ORDER BY order_index ASC', [e.id as string]).map((f) => ({
      ...f,
      constraints: JSON.parse(f.constraints as string),
    })),
  }));

  const relations = dbAll(pdb, 'SELECT * FROM entity_relations WHERE project_id = ?', [id]);

  const tasks = dbAll(pdb, 'SELECT * FROM tasks WHERE project_id = ? ORDER BY phase ASC, order_index ASC', [id]).map((t) => {
    const deps = dbAll(pdb, 'SELECT depends_on_task_id FROM task_dependencies WHERE task_id = ?', [t.id as string]);
    return { ...t, deliverables: JSON.parse(t.deliverables as string), dependencies: deps.map((d) => d.depends_on_task_id as string) };
  });

  const decisions = dbAll(pdb, 'SELECT * FROM decisions WHERE project_id = ? ORDER BY created_at DESC', [id]);
  const openIssues = dbAll(pdb, 'SELECT * FROM open_issues WHERE project_id = ? AND resolved = 0 ORDER BY severity ASC, created_at DESC', [id]);
  const recentRuns = dbAll(pdb, 'SELECT * FROM agent_runs WHERE project_id = ? ORDER BY started_at DESC LIMIT 20', [id]);

  return {
    project,
    modules: modules.map((m) => ({ ...m, inputs: JSON.parse(m.inputs as string), outputs: JSON.parse(m.outputs as string), dependencies: JSON.parse(m.dependencies as string), directories: JSON.parse(m.directories as string) })),
    recent_changes: recentChanges, recent_runs: recentRuns, current_phase: currentPhase,
    api_contracts: apiContracts, data_models: { entities, relations },
    tasks, decisions, open_issues: openIssues,
  };
}

export function createProject(input: { name: string; description?: string; tech_stack?: Record<string, string> }): Project {
  const existing = dbGetGlobal('SELECT id FROM projects WHERE name = ?', [input.name]);
  if (existing) conflict('Project name already exists');

  const id = uuidv4();
  const now = new Date().toISOString();

  dbRunGlobal('INSERT INTO projects (id, name, description, tech_stack, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, input.name, input.description || '', JSON.stringify(input.tech_stack || {}), now, now]);

  createProjectDb(id);

  return getProject(id);
}

export function updateProject(id: string, input: Record<string, unknown>): Project {
  const existing = getProject(id);

  if (input.name && input.name !== existing.name) {
    const dup = dbGetGlobal('SELECT id FROM projects WHERE name = ? AND id != ?', [input.name as string, id]);
    if (dup) conflict('Project name already exists');
  }

  const updates: string[] = [];
  const values: unknown[] = [];
  if (input.name !== undefined) { updates.push('name = ?'); values.push(input.name); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (input.tech_stack !== undefined) { updates.push('tech_stack = ?'); values.push(JSON.stringify(input.tech_stack)); }
  if (input.status !== undefined) { updates.push('status = ?'); values.push(input.status); }

  if (updates.length === 0) return existing;

  updates.push('updated_at = ?');
  values.push(new Date().toISOString());
  values.push(id);

  dbRunGlobal(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`, values);
  return getProject(id);
}

export function deleteProject(id: string): boolean {
  getProject(id);
  dbRunGlobal('DELETE FROM projects WHERE id = ?', [id]);
  deleteProjectDb(id);
  return true;
}
