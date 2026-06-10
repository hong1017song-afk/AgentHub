import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import type { Migration } from './types.js';

const DATA_DIR = process.env.AGENT_HUB_DATA_DIR || path.join(process.env.HOME || '', '.agent-hub');
const GLOBAL_DB_PATH = path.join(DATA_DIR, 'agent-hub.db');
const PROJECTS_DIR = path.join(DATA_DIR, 'projects');

let globalDb: SqlJsDatabase | null = null;
type SqlDbConstructor = new (data?: ArrayLike<number> | Buffer | null) => SqlJsDatabase;
let SqlConstructor: SqlDbConstructor | null = null;
const projectDbs = new Map<string, SqlJsDatabase>();

export function getGlobalDb(): SqlJsDatabase {
  if (!globalDb) throw new Error('Database not initialized. Call initDatabase() first.');
  return globalDb;
}

export function getProjectDb(projectId: string): SqlJsDatabase {
  const existing = projectDbs.get(projectId);
  if (existing) return existing;
  if (!SqlConstructor) throw new Error('SQL constructor not initialized.');

  const projectDbPath = path.join(PROJECTS_DIR, `${projectId}.db`);
  if (fs.existsSync(projectDbPath)) {
    const fileBuffer = fs.readFileSync(projectDbPath);
    const db = new SqlConstructor(fileBuffer);
    db.run('PRAGMA foreign_keys = ON');
    projectDbs.set(projectId, db);
    return db;
  }

  throw new Error(`Project database not found: ${projectId}`);
}

export function createProjectDb(projectId: string): SqlJsDatabase {
  const existing = projectDbs.get(projectId);
  if (existing) return existing;

  if (!fs.existsSync(PROJECTS_DIR)) fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  if (!SqlConstructor) throw new Error('SQL constructor not initialized. Call initDatabase() first.');

  const db = new SqlConstructor();
  db.run('PRAGMA foreign_keys = ON');

  projectDbs.set(projectId, db);
  runProjectMigrations(projectId, db);
  saveProjectToDisk(projectId, db);

  return db;
}

export function deleteProjectDb(projectId: string): void {
  const db = projectDbs.get(projectId);
  if (db) { db.close(); projectDbs.delete(projectId); }

  const projectDbPath = path.join(PROJECTS_DIR, `${projectId}.db`);
  if (fs.existsSync(projectDbPath)) fs.unlinkSync(projectDbPath);
}

export function dbAllGlobal(sql: string, params: unknown[] = []): Record<string, unknown>[] {
  return dbAll(getGlobalDb(), sql, params);
}

export function dbGetGlobal(sql: string, params: unknown[] = []): Record<string, unknown> | null {
  return dbGet(getGlobalDb(), sql, params);
}

export function dbRunGlobal(sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number } {
  const result = dbRun(getGlobalDb(), sql, params);
  saveGlobalToDisk();
  return result;
}

export function dbAllProject(projectId: string, sql: string, params: unknown[] = []): Record<string, unknown>[] {
  return dbAll(getProjectDb(projectId), sql, params);
}

export function dbGetProject(projectId: string, sql: string, params: unknown[] = []): Record<string, unknown> | null {
  return dbGet(getProjectDb(projectId), sql, params);
}

export function dbRunProject(projectId: string, sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number } {
  const result = dbRun(getProjectDb(projectId), sql, params);
  saveProjectToDisk(projectId);
  return result;
}

export function dbAll(database: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown>[] {
  const stmt = database.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  const results: Record<string, unknown>[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row);
  }
  stmt.free();
  return results;
}

export function dbGet(database: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown> | null {
  const stmt = database.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  let result: Record<string, unknown> | null = null;
  if (stmt.step()) {
    result = stmt.getAsObject();
  }
  stmt.free();
  return result;
}

export function dbRun(database: SqlJsDatabase, sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number } {
  const stmt = database.prepare(sql);
  if (params.length > 0) stmt.bind(params);
  stmt.step();
  stmt.free();
  return { changes: database.getRowsModified(), lastInsertRowid: 0 };
}

export function saveGlobalToDisk(): void {
  if (!globalDb || !fs.existsSync(DATA_DIR)) return;
  const data = globalDb.export();
  fs.writeFileSync(GLOBAL_DB_PATH, Buffer.from(data));
}

export function getLoadedProjectDbIds(): string[] {
  return Array.from(projectDbs.keys());
}

export function saveProjectToDisk(projectId: string, db?: SqlJsDatabase): void {
  const database = db || projectDbs.get(projectId);
  if (!database || !fs.existsSync(PROJECTS_DIR)) return;
  const projectDbPath = path.join(PROJECTS_DIR, `${projectId}.db`);
  const data = database.export();
  fs.writeFileSync(projectDbPath, Buffer.from(data));
}

export function saveAllProjectDbs(): void {
  for (const [projectId, db] of projectDbs) {
    saveProjectToDisk(projectId, db);
  }
}

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (globalDb) return globalDb;

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(PROJECTS_DIR)) fs.mkdirSync(PROJECTS_DIR, { recursive: true });

  const SQL = await initSqlJs();
  SqlConstructor = SQL.Database;

  if (fs.existsSync(GLOBAL_DB_PATH)) {
    const fileBuffer = fs.readFileSync(GLOBAL_DB_PATH);
    globalDb = new SqlConstructor(fileBuffer);
  } else {
    globalDb = new SqlConstructor();
  }

  globalDb.run('PRAGMA foreign_keys = ON');
  runGlobalMigrations();
  saveGlobalToDisk();

  const projectFiles = fs.readdirSync(PROJECTS_DIR).filter((f) => f.endsWith('.db'));
  for (const file of projectFiles) {
    const projectId = file.replace('.db', '');
    const projectPath = path.join(PROJECTS_DIR, file);
    const projDb = new SqlConstructor(fs.readFileSync(projectPath));
    projDb.run('PRAGMA foreign_keys = ON');
    projectDbs.set(projectId, projDb);
  }

  return globalDb;
}

export function closeDatabase(): void {
  saveGlobalToDisk();
  if (globalDb) { globalDb.close(); globalDb = null; }

  for (const [projectId, db] of projectDbs) {
    saveProjectToDisk(projectId, db);
    db.close();
  }
  projectDbs.clear();
}

function runGlobalMigrations(): void {
  const d = getGlobalDb();
  d.run(`CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, applied_at TEXT NOT NULL DEFAULT (datetime('now')))`);

  const migrations: Migration[] = [
    {
      name: 'v1_global_schema',
      sql: `
        CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, description TEXT NOT NULL DEFAULT '',
          tech_stack TEXT NOT NULL DEFAULT '{}',
          status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'archived')),
          created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
        CREATE INDEX IF NOT EXISTS idx_projects_name ON projects(name);

        CREATE TABLE IF NOT EXISTS agents (
          id TEXT PRIMARY KEY, name TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('cursor', 'codex', 'claude-code', 'antigravity', 'custom')),
          description TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
      `,
    },
    {
      name: 'v2_seed_agents',
      sql: `
        INSERT OR IGNORE INTO agents (id, name, type, description) VALUES
          ('agent-cursor', 'Cursor', 'cursor', 'Cursor AI-powered code editor with agent mode'),
          ('agent-codex', 'Codex', 'codex', 'OpenCode CLI agent for software engineering'),
          ('agent-claude-code', 'Claude Code', 'claude-code', 'Anthropic Claude Code agent'),
          ('agent-antigravity', 'Antigravity', 'antigravity', 'Antigravity AI coding assistant'),
          ('agent-custom', 'Custom Agent', 'custom', 'Generic custom coding agent');
      `,
    },
  ];

  for (const migration of migrations) {
    const stmt = d.prepare('SELECT id FROM _migrations WHERE name = ?');
    stmt.bind([migration.name]);
    const existing = stmt.step();
    stmt.free();
    if (existing) continue;

    d.run(migration.sql);
    d.run('INSERT INTO _migrations (id, name) VALUES (?, ?)', [uuidv4(), migration.name]);
    console.log(`Global migration applied: ${migration.name}`);
  }

  saveGlobalToDisk();
}

function runProjectMigrations(projectId: string, d: SqlJsDatabase): void {
  d.run(`CREATE TABLE IF NOT EXISTS _migrations (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, applied_at TEXT NOT NULL DEFAULT (datetime('now')))`);

  const migrations: Migration[] = [
    {
      name: 'v1_project_schema',
      sql: `
        CREATE TABLE IF NOT EXISTS agent_runs (
          id TEXT PRIMARY KEY, agent_id TEXT NOT NULL, project_id TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'started' CHECK(status IN ('started', 'completed', 'failed')),
          summary TEXT DEFAULT '', started_at TEXT NOT NULL DEFAULT (datetime('now')), ended_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_agent_runs_agent ON agent_runs(agent_id);
        CREATE INDEX IF NOT EXISTS idx_agent_runs_project ON agent_runs(project_id);

        CREATE TABLE IF NOT EXISTS project_modules (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('frontend', 'backend', 'database', 'devops', 'fullstack')),
          description TEXT DEFAULT '', inputs TEXT DEFAULT '[]', outputs TEXT DEFAULT '[]',
          dependencies TEXT DEFAULT '[]', directories TEXT DEFAULT '[]',
          created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_project_modules_project ON project_modules(project_id);

        CREATE TABLE IF NOT EXISTS file_changes (
          id TEXT PRIMARY KEY, run_id TEXT NOT NULL, project_id TEXT NOT NULL,
          module_id TEXT, file_path TEXT NOT NULL,
          change_type TEXT NOT NULL CHECK(change_type IN ('created', 'modified', 'deleted')),
          description TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_file_changes_project ON file_changes(project_id);
        CREATE INDEX IF NOT EXISTS idx_file_changes_run ON file_changes(run_id);

        CREATE TABLE IF NOT EXISTS api_contracts (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
          method TEXT NOT NULL CHECK(method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')),
          path TEXT NOT NULL, request_schema TEXT DEFAULT '{}', response_schema TEXT DEFAULT '{}',
          error_codes TEXT DEFAULT '[]', caller TEXT DEFAULT '', version INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_api_contracts_project ON api_contracts(project_id);

        CREATE TABLE IF NOT EXISTS entity_models (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, name TEXT NOT NULL,
          description TEXT DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_entity_models_project ON entity_models(project_id);

        CREATE TABLE IF NOT EXISTS field_definitions (
          id TEXT PRIMARY KEY, entity_id TEXT NOT NULL, name TEXT NOT NULL, field_type TEXT NOT NULL,
          constraints TEXT DEFAULT '[]', is_primary_key INTEGER DEFAULT 0, is_foreign_key INTEGER DEFAULT 0,
          fk_reference TEXT, order_index INTEGER DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_field_definitions_entity ON field_definitions(entity_id);

        CREATE TABLE IF NOT EXISTS entity_relations (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, source_entity_id TEXT NOT NULL,
          target_entity_id TEXT NOT NULL,
          relation_type TEXT NOT NULL CHECK(relation_type IN ('one_to_one', 'one_to_many', 'many_to_many')),
          description TEXT DEFAULT ''
        );
        CREATE INDEX IF NOT EXISTS idx_entity_relations_project ON entity_relations(project_id);

        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, title TEXT NOT NULL,
          description TEXT DEFAULT '', phase INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'completed', 'cancelled')),
          priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('high', 'medium', 'low')),
          assigned_agent_type TEXT, assigned_agent_id TEXT,
          deliverables TEXT DEFAULT '[]', order_index INTEGER DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
        CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);

        CREATE TABLE IF NOT EXISTS task_dependencies (
          id TEXT PRIMARY KEY, task_id TEXT NOT NULL, depends_on_task_id TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_task_deps_task ON task_dependencies(task_id);

        CREATE TABLE IF NOT EXISTS decisions (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, title TEXT NOT NULL,
          description TEXT NOT NULL, reason TEXT DEFAULT '', impact TEXT DEFAULT '',
          status TEXT NOT NULL DEFAULT 'proposed' CHECK(status IN ('proposed', 'accepted', 'deprecated')),
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_decisions_project ON decisions(project_id);

        CREATE TABLE IF NOT EXISTS open_issues (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, title TEXT NOT NULL,
          description TEXT DEFAULT '',
          severity TEXT NOT NULL DEFAULT 'medium' CHECK(severity IN ('blocker', 'high', 'medium', 'low')),
          resolved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_open_issues_project ON open_issues(project_id);

        CREATE TABLE IF NOT EXISTS snapshots (
          id TEXT PRIMARY KEY, project_id TEXT NOT NULL, version INTEGER NOT NULL,
          content_json TEXT NOT NULL, content_markdown TEXT DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );
        CREATE INDEX IF NOT EXISTS idx_snapshots_project ON snapshots(project_id);
      `,
    },
  ];

  for (const migration of migrations) {
    const stmt = d.prepare('SELECT id FROM _migrations WHERE name = ?');
    stmt.bind([migration.name]);
    const existing = stmt.step();
    stmt.free();
    if (existing) continue;

    d.run(migration.sql);
    d.run('INSERT INTO _migrations (id, name) VALUES (?, ?)', [uuidv4(), migration.name]);
    console.log(`Project migration applied for ${projectId}: ${migration.name}`);
  }
}
