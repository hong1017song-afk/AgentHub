import { z } from 'zod';

export const createModuleSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['frontend', 'backend', 'database', 'devops', 'fullstack']),
  description: z.string().max(1000).optional().default(''),
  inputs: z.array(z.string()).optional().default([]),
  outputs: z.array(z.string()).optional().default([]),
  dependencies: z.array(z.string()).optional().default([]),
  directories: z.array(z.string()).optional().default([]),
});

export const updateModuleSchema = createModuleSchema.partial();

export const writeChangesSchema = z.object({
  agent_id: z.string().min(1),
  changes: z.array(z.object({
    file_path: z.string().min(1),
    change_type: z.enum(['created', 'modified', 'deleted']),
    module_id: z.string().optional(),
    description: z.string().max(500).optional().default(''),
  })).min(1),
  summary: z.string().max(1000).optional(),
  new_api_contracts: z.array(z.object({
    name: z.string(),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
    path: z.string(),
    request_schema: z.record(z.unknown()).optional().default({}),
    response_schema: z.record(z.unknown()).optional().default({}),
    error_codes: z.array(z.string()).optional().default([]),
    caller: z.string().optional().default(''),
  })).optional(),
  modified_api_contracts: z.array(z.record(z.unknown())).optional(),
  new_data_tables: z.array(z.string()).optional(),
  technical_decisions: z.array(z.object({
    title: z.string(),
    reason: z.string(),
    impact: z.string().optional().default(''),
  })).optional(),
  open_issues: z.array(z.object({
    title: z.string(),
    description: z.string().optional().default(''),
    severity: z.enum(['blocker', 'high', 'medium', 'low']).optional().default('medium'),
  })).optional(),
  next_agent_must_know: z.string().optional(),
});

export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type WriteChangesInput = z.infer<typeof writeChangesSchema>;
