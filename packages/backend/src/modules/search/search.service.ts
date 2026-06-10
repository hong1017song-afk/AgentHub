import { getProjectDb, dbAll, dbAllGlobal } from '../../dal/database.js';
import type { SearchResult } from '@agent-hub/shared';

export function search(query: string, filters?: { project_id?: string; type?: string }): { results: SearchResult[]; total: number } {
  const likeQuery = `%${query.trim()}%`;
  const results: SearchResult[] = [];

  const projectIds: string[] = [];
  if (filters?.project_id) {
    projectIds.push(filters.project_id);
  } else {
    const projects = dbAllGlobal('SELECT id FROM projects WHERE status = ?', ['active']);
    projectIds.push(...projects.map((p) => p.id as string));
  }

  const searchEntity = (projDb: import('sql.js').Database, type: string, sql: string, params: string[], titleCol: string, excerptCol: string, projectId: string, projectName: string) => {
    try {
      const rows = dbAll(projDb, sql, params);
      for (const row of rows) {
        results.push({
          type: type as SearchResult['type'],
          id: row.id as string,
          title: row[titleCol] as string,
          excerpt: (row[excerptCol] as string || '').substring(0, 200),
          project_id: projectId,
          project_name: projectName,
        });
      }
    } catch { /* skip */ }
  };

  for (const projectId of projectIds) {
    const projDb = getProjectDb(projectId);
    const projRow = dbAllGlobal('SELECT name FROM projects WHERE id = ?', [projectId]);
    const projectName = projRow[0]?.name as string || 'Unknown';

    if (!filters?.type || filters.type === 'all' || filters.type === 'project') {
      searchEntity(projDb, 'project',
        `SELECT p.id, p.name as title, p.description as excerpt FROM projects p WHERE p.id = ? AND (p.name LIKE ? OR p.description LIKE ?) LIMIT 5`,
        [projectId, likeQuery, likeQuery], 'title', 'excerpt', projectId, projectName);
    }

    if (!filters?.type || filters.type === 'all' || filters.type === 'api_contract') {
      searchEntity(projDb, 'api_contract',
        `SELECT id, name as title, path as excerpt FROM api_contracts WHERE project_id = ? AND (name LIKE ? OR path LIKE ?) LIMIT 10`,
        [projectId, likeQuery, likeQuery], 'title', 'excerpt', projectId, projectName);
    }

    if (!filters?.type || filters.type === 'all' || filters.type === 'entity') {
      searchEntity(projDb, 'entity',
        `SELECT id, name as title, description as excerpt FROM entity_models WHERE project_id = ? AND (name LIKE ? OR description LIKE ?) LIMIT 10`,
        [projectId, likeQuery, likeQuery], 'title', 'excerpt', projectId, projectName);
    }

    if (!filters?.type || filters.type === 'all' || filters.type === 'decision') {
      searchEntity(projDb, 'decision',
        `SELECT id, title, description as excerpt FROM decisions WHERE project_id = ? AND (title LIKE ? OR description LIKE ?) LIMIT 10`,
        [projectId, likeQuery, likeQuery], 'title', 'excerpt', projectId, projectName);
    }

    if (!filters?.type || filters.type === 'all' || filters.type === 'task') {
      searchEntity(projDb, 'task',
        `SELECT id, title, description as excerpt FROM tasks WHERE project_id = ? AND (title LIKE ? OR description LIKE ?) LIMIT 10`,
        [projectId, likeQuery, likeQuery], 'title', 'excerpt', projectId, projectName);
    }
  }

  results.sort((a, b) => a.title.localeCompare(b.title));
  return { results, total: results.length };
}
