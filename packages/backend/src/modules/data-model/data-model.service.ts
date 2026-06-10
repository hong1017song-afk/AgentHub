import { v4 as uuidv4 } from 'uuid';
import { getProjectDb, dbAll, dbGet, dbRun, saveProjectToDisk } from '../../dal/database.js';
import { notFound, badRequest, withProjectAccess } from '../../middleware/error-handler.js';
import type { EntityModel, EntityRelation } from '@agent-hub/shared';

function pdb(projectId: string) { return getProjectDb(projectId); }

function rowToEntity(row: Record<string, unknown>): EntityModel {
  return { id: row.id as string, project_id: row.project_id as string, name: row.name as string, description: row.description as string, created_at: row.created_at as string, updated_at: row.updated_at as string };
}

function rowToRelation(row: Record<string, unknown>): EntityRelation {
  return { id: row.id as string, project_id: row.project_id as string, source_entity_id: row.source_entity_id as string, target_entity_id: row.target_entity_id as string, relation_type: row.relation_type as EntityRelation['relation_type'], description: row.description as string };
}

export function listEntities(projectId: string): { entities: EntityModel[]; relations: EntityRelation[] } {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  return { entities: dbAll(db, 'SELECT * FROM entity_models WHERE project_id = ? ORDER BY name ASC', [projectId]).map(rowToEntity), relations: dbAll(db, 'SELECT * FROM entity_relations WHERE project_id = ?', [projectId]).map(rowToRelation) };
}

export function getEntity(projectId: string, entityId: string): EntityModel {
  const row = dbGet(pdb(projectId), 'SELECT * FROM entity_models WHERE id = ? AND project_id = ?', [entityId, projectId]);
  if (!row) notFound('EntityModel');
  return rowToEntity(row);
}

export function createEntity(projectId: string, input: { name: string; description?: string; fields?: Record<string, unknown>[] }): EntityModel {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  const id = uuidv4();
  const now = new Date().toISOString();
  dbRun(db, 'INSERT INTO entity_models (id, project_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [id, projectId, input.name, input.description || '', now, now]);
  if (input.fields && input.fields.length > 0) {
    for (const f of input.fields) {
      dbRun(db, `INSERT INTO field_definitions (id, entity_id, name, field_type, constraints, is_primary_key, is_foreign_key, fk_reference, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [uuidv4(), id, (f as Record<string, unknown>).name, (f as Record<string, unknown>).field_type, JSON.stringify((f as Record<string, unknown>).constraints || []), (f as Record<string, unknown>).is_primary_key || 0, (f as Record<string, unknown>).is_foreign_key || 0, (f as Record<string, unknown>).fk_reference || null, (f as Record<string, unknown>).order_index || 0]);
    }
  }
  saveProjectToDisk(projectId);
  return getEntity(projectId, id);
}

export function updateEntity(projectId: string, entityId: string, input: Record<string, unknown> & { fields?: Record<string, unknown>[] }): EntityModel {
  const db = pdb(projectId);
  getEntity(projectId, entityId);
  const updates: string[] = []; const values: unknown[] = [];
  if (input.name !== undefined) { updates.push('name = ?'); values.push(input.name); }
  if (input.description !== undefined) { updates.push('description = ?'); values.push(input.description); }
  if (updates.length > 0) { updates.push('updated_at = ?'); values.push(new Date().toISOString()); values.push(entityId); dbRun(db, `UPDATE entity_models SET ${updates.join(', ')} WHERE id = ?`, values); }
  if (input.fields !== undefined) {
    dbRun(db, 'DELETE FROM field_definitions WHERE entity_id = ?', [entityId]);
    for (const f of input.fields) { dbRun(db, `INSERT INTO field_definitions (id, entity_id, name, field_type, constraints, is_primary_key, is_foreign_key, fk_reference, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [uuidv4(), entityId, (f as Record<string, unknown>).name, (f as Record<string, unknown>).field_type, JSON.stringify((f as Record<string, unknown>).constraints || []), (f as Record<string, unknown>).is_primary_key || 0, (f as Record<string, unknown>).is_foreign_key || 0, (f as Record<string, unknown>).fk_reference || null, (f as Record<string, unknown>).order_index || 0]); }
  }
  saveProjectToDisk(projectId);
  return getEntity(projectId, entityId);
}

export function deleteEntity(projectId: string, entityId: string): boolean {
  getEntity(projectId, entityId);
  dbRun(pdb(projectId), 'DELETE FROM entity_models WHERE id = ? AND project_id = ?', [entityId, projectId]);
  saveProjectToDisk(projectId);
  return true;
}

export function createRelation(projectId: string, input: { source_entity_id: string; target_entity_id: string; relation_type: string; description?: string }): EntityRelation {
  withProjectAccess(projectId);
  const db = pdb(projectId);
  if (!dbGet(db, 'SELECT id FROM entity_models WHERE id = ? AND project_id = ?', [input.source_entity_id, projectId])) badRequest('Source entity not found in this project');
  if (!dbGet(db, 'SELECT id FROM entity_models WHERE id = ? AND project_id = ?', [input.target_entity_id, projectId])) badRequest('Target entity not found in this project');
  const id = uuidv4();
  dbRun(db, `INSERT INTO entity_relations (id, project_id, source_entity_id, target_entity_id, relation_type, description) VALUES (?, ?, ?, ?, ?, ?)`, [id, projectId, input.source_entity_id, input.target_entity_id, input.relation_type, input.description || '']);
  saveProjectToDisk(projectId);
  return dbGet(db, 'SELECT * FROM entity_relations WHERE id = ?', [id]) as unknown as EntityRelation;
}

export function deleteRelation(projectId: string, relationId: string): boolean {
  const row = dbGet(pdb(projectId), 'SELECT id FROM entity_relations WHERE id = ? AND project_id = ?', [relationId, projectId]);
  if (!row) notFound('EntityRelation');
  dbRun(pdb(projectId), 'DELETE FROM entity_relations WHERE id = ? AND project_id = ?', [relationId, projectId]);
  saveProjectToDisk(projectId);
  return true;
}
