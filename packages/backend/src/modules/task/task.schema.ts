import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional().default(''),
  phase: z.number().int().min(0).optional().default(1),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  assigned_agent_type: z.string().optional(),
  depends_on: z.array(z.string()).optional().default([]),
});

export const updateTaskSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'cancelled']).optional(),
  assigned_agent_id: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  deliverables: z.array(z.string()).optional(),
  order_index: z.number().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
