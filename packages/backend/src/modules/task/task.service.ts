import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { notFound, badRequest, dependencyNotMet, withProjectAccess } from '../../middleware/error-handler.js';
import type { Task, TaskDependency } from '@agent-hub/shared';

function pdb(projectId: string) { return getProjectDb(projectId); }

function rowToTask(row: Record<string, unknown>): Task {
  return { id: row.id as string, project_id: row.project_id as string, title: row.title as string, description: row.description as string, phase: row.phase as number, status: row.status as Task['status'], priority: row.priority as Task['priority'], assigned_agent_type: row.assigned_agent_type as string | null, assigned_agent_id: row.assigned_agent_id as string | null, deliverables: JSON.parse(row.deliverables as string), order_index: row.order_index as number };
}

export function listTasks(projectId: string, filters?: { phase?: number; status?: string; agent_type?: string }): Task[] {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  let sql = 'SELECT * FROM tasks WHERE project_id = ?';
  const params: (string | number)[] = [projectId];
  if (filters?.phase !== undefined) { sql += ' AND phase = ?'; params.push(filters.phase); }
  if (filters?.status) { sql += ' AND status = ?'; params.push(filters.status); }
  if (filters?.agent_type) { sql += ' AND assigned_agent_type = ?'; params.push(filters.agent_type); }
  sql += ' ORDER BY phase ASC, order_index ASC, priority DESC';
  return dbAll(db, sql, params).map(rowToTask);
}

export function getTask(projectId: string, taskId: string): Task {
  const row = dbGet(pdb(projectId), 'SELECT * FROM tasks WHERE id = ? AND project_id = ?', [taskId, projectId]);
  if (!row) notFound('Task');
  return rowToTask(row);
}

export function getTaskDependencies(projectId: string, taskId: string): { task: Task; dependencies: TaskDependency[]; dependents: Task[] } {
  const task = getTask(projectId, taskId);
  const db = pdb(projectId);
  const dependencies = dbAll(db, 'SELECT * FROM task_dependencies WHERE task_id = ?', [taskId]) as unknown as TaskDependency[];
  const dependents = dbAll(db, 'SELECT t.* FROM tasks t JOIN task_dependencies td ON t.id = td.task_id WHERE td.depends_on_task_id = ?', [taskId]).map(rowToTask);
  return { task, dependencies, dependents };
}

export function createTask(projectId: string, input: { title: string; description?: string; phase?: number; priority?: string; assigned_agent_type?: string; depends_on?: string[] }): Task {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const id = uuidv4();
  if (input.depends_on) { for (const depId of input.depends_on) { if (!dbGet(db, 'SELECT id FROM tasks WHERE id = ? AND project_id = ?', [depId, projectId])) badRequest(`Dependency task ${depId} not found`); } }
  dbRun(db, `INSERT INTO tasks (id, project_id, title, description, phase, status, priority, assigned_agent_type, deliverables, order_index) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?, '[]', ?)`, [id, projectId, input.title, input.description || '', input.phase ?? 1, input.priority || 'medium', input.assigned_agent_type || null, 0]);
  if (input.depends_on && input.depends_on.length > 0) { for (const depId of input.depends_on) dbRun(db, 'INSERT INTO task_dependencies (id, task_id, depends_on_task_id) VALUES (?, ?, ?)', [uuidv4(), id, depId]); }
  saveProjectToDisk(projectId);
  return getTask(projectId, id);
}

export function updateTask(projectId: string, taskId: string, input: Record<string, unknown>): Task {
  const db = pdb(projectId);
  const task = getTask(projectId, taskId);
  if (input.status === 'in_progress' || input.status === 'completed') {
    const deps = dbAll(db, 'SELECT td.depends_on_task_id, t.status as dep_status FROM task_dependencies td JOIN tasks t ON td.depends_on_task_id = t.id WHERE td.task_id = ?', [taskId]) as { depends_on_task_id: string; dep_status: string }[];
    for (const dep of deps) { if (dep.dep_status !== 'completed') dependencyNotMet(`Task ${dep.depends_on_task_id} must be completed first`); }
  }
  const updates: string[] = []; const values: unknown[] = [];
  if (input.status !== undefined) { updates.push('status = ?'); values.push(input.status); }
  if (input.title !== undefined) { updates.push('title = ?'); values.push(input.title); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (input.priority !== undefined) { updates.push('priority = ?'); values.push(input.priority); }
  if (input.assigned_agent_id !== undefined) { updates.push('assigned_agent_id = ?'); values.push(input.assigned_agent_id); }
  if (input.deliverables !== undefined) { updates.push('deliverables = ?'); values.push(JSON.stringify(input.deliverables)); }
  if (input.order_index !== undefined) { updates.push('order_index = ?'); values.push(input.order_index); }
  if (updates.length === 0) return task;
  values.push(taskId);
  dbRun(db, `UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, values);
  saveProjectToDisk(projectId);
  return getTask(projectId, taskId);
}

export function deleteTask(projectId: string, taskId: string): boolean {
  const db = pdb(projectId);
  getTask(projectId, taskId);
  const blocked = dbGet(db, 'SELECT COUNT(*) as count FROM task_dependencies WHERE depends_on_task_id = ?', [taskId]) as { count: number };
  if (blocked.count > 0) badRequest('Task is a dependency of other tasks');
  dbRun(db, 'DELETE FROM task_dependencies WHERE task_id = ?', [taskId]);
  dbRun(db, 'DELETE FROM tasks WHERE id = ? AND project_id = ?', [taskId, projectId]);
  saveProjectToDisk(projectId);
  return true;
}
