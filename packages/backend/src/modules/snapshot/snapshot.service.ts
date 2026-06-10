import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { withProjectAccess } from '../../middleware/error-handler.js';
import type { Snapshot, AgentHubSnapshot, ApiContractSummary, DatabaseEntitySummary, PhaseTasks, DecisionSummary, OpenIssueSummary, ModuleSummary, DatabaseFieldSummary } from '@agent-hub/shared';
import { listModules } from '../context/context.service.js';
import { getProject } from '../project/project.service.js';

function pdb(projectId: string) { return getProjectDb(projectId); }

export function listSnapshots(projectId: string): Snapshot[] {
  withProjectAccess(projectId);
  return dbAll(pdb(projectId), 'SELECT * FROM snapshots WHERE project_id = ? ORDER BY version DESC', [projectId]) as unknown as Snapshot[];
}

export function getLatestSnapshot(projectId: string): Snapshot | null {
  return dbGet(pdb(projectId), 'SELECT * FROM snapshots WHERE project_id = ? ORDER BY version DESC LIMIT 1', [projectId]) as unknown as Snapshot | null;
}

export function generateSnapshot(projectId: string): Snapshot {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const project = getProject(projectId);
  const modules = listModules(projectId);

  const contractsRaw = dbAll(db, 'SELECT * FROM api_contracts WHERE project_id = ? ORDER BY path ASC', [projectId]);

  const tasksRaw = dbAll(db, 'SELECT * FROM tasks WHERE project_id = ? ORDER BY phase ASC, order_index ASC', [projectId]);

  const entitiesData = dbAll(db, 'SELECT * FROM entity_models WHERE project_id = ? ORDER BY name ASC', [projectId]);
  const entitySchemas: DatabaseEntitySummary[] = [];
  for (const entity of entitiesData) {
    const fields = dbAll(db, 'SELECT * FROM field_definitions WHERE entity_id = ? ORDER BY order_index ASC', [entity.id as string]);
    entitySchemas.push({
      entity: entity.name as string,
      fields: fields.map((f) => {
        const field: DatabaseFieldSummary = { name: f.name as string, type: f.field_type as string };
        if (f.is_primary_key) field.pk = true;
        if (f.is_foreign_key) field.fk = f.fk_reference as string;
        if ((JSON.parse(f.constraints as string) as string[]).includes('UNIQUE')) field.unique = true;
        if ((JSON.parse(f.constraints as string) as string[]).includes('NOT NULL')) field.not_null = true;
        return field;
      }),
    });
  }

  const phaseMap = new Map<number, PhaseTasks>();
  for (const task of tasksRaw) {
    const t = { id: task.id as string, title: task.title as string, phase: task.phase as number, priority: task.priority as string, assigned_agent_type: task.assigned_agent_type as string | null, deliverables: JSON.parse(task.deliverables as string), status: task.status as string, order_index: task.order_index as number };
    if (!phaseMap.has(t.phase)) phaseMap.set(t.phase, { phase: t.phase, tasks: [] });
    const deps = dbAll(db, 'SELECT depends_on_task_id FROM task_dependencies WHERE task_id = ?', [t.id]) as { depends_on_task_id: string }[];
    phaseMap.get(t.phase)!.tasks.push({ id: t.id, title: t.title, agent_type: t.assigned_agent_type || 'unknown', priority: t.priority, depends_on: deps.map((d) => d.depends_on_task_id) });
  }

  const decisionsRaw = dbAll(db, 'SELECT * FROM decisions WHERE project_id = ? ORDER BY created_at DESC', [projectId]);
  const issuesRaw = dbAll(db, 'SELECT * FROM open_issues WHERE project_id = ? AND resolved = 0 ORDER BY severity ASC, created_at DESC', [projectId]);

  const snapshot: AgentHubSnapshot = {
    project_name: project.name,
    architecture: { frontend: (project.tech_stack as Record<string, string>)?.frontend || '', backend: (project.tech_stack as Record<string, string>)?.backend || '', database: (project.tech_stack as Record<string, string>)?.database || '' },
    modules: modules.map((m): ModuleSummary => ({ name: m.name, type: m.type, depends_on: m.dependencies, directory: m.directories[0] || '' })),
    api_contracts: contractsRaw.map((c): ApiContractSummary => ({ method: c.method as string, path: c.path as string, module: c.name as string })),
    database_schema: entitySchemas,
    tasks: Array.from(phaseMap.values()).sort((a, b) => a.phase - b.phase),
    decisions: decisionsRaw.map((d): DecisionSummary => ({ title: d.title as string, reason: d.reason as string, status: d.status as string })),
    open_issues: issuesRaw.map((i): OpenIssueSummary => ({ title: i.title as string, severity: i.severity as string, description: i.description as string })),
  };

  const latest = getLatestSnapshot(projectId);
  const newVersion = (latest?.version || 0) + 1;
  const id = uuidv4();
  const now = new Date().toISOString();
  const contentJson = JSON.stringify(snapshot, null, 2);
  const contentMarkdown = generateMarkdownSummary(snapshot);

  dbRun(db, 'INSERT INTO snapshots (id, project_id, version, content_json, content_markdown, created_at) VALUES (?, ?, ?, ?, ?, ?)', [id, projectId, newVersion, contentJson, contentMarkdown, now]);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM snapshots WHERE id = ?', [id]) as unknown as Snapshot;
}

export function exportSnapshot(projectId: string): { json: string; markdown: string } | null {
  const snapshot = getLatestSnapshot(projectId);
  if (!snapshot) return null;
  return { json: snapshot.content_json, markdown: snapshot.content_markdown };
}

function generateMarkdownSummary(snapshot: AgentHubSnapshot): string {
  let md = `# ${snapshot.project_name}\n\n## Architecture\n`;
  md += `- Frontend: ${snapshot.architecture.frontend}\n- Backend: ${snapshot.architecture.backend}\n- Database: ${snapshot.architecture.database}\n\n`;
  md += `## Modules (${snapshot.modules.length})\n`; for (const m of snapshot.modules) md += `- **${m.name}** (${m.type}) → ${m.directory}\n`;
  md += `\n## API Contracts (${snapshot.api_contracts.length})\n`; for (const c of snapshot.api_contracts) md += `- \`${c.method} ${c.path}\` — ${c.module}\n`;
  md += `\n## Database Schema\n`; for (const e of snapshot.database_schema) md += `- **${e.entity}**: ${e.fields.map((f) => `${f.name}:${f.type}`).join(', ')}\n`;
  if (snapshot.decisions.length) { md += `\n## Decisions (${snapshot.decisions.length})\n`; for (const d of snapshot.decisions) md += `- [${d.status}] ${d.title}\n  ${d.reason}\n`; }
  if (snapshot.open_issues.length) { md += `\n## Open Issues (${snapshot.open_issues.length})\n`; for (const i of snapshot.open_issues) md += `- [${i.severity}] ${i.title}\n`; }
  return md;
}
