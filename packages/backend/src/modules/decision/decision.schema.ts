import { z } from 'zod';

export const createDecisionSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  reason: z.string().max(2000).optional().default(''),
  impact: z.string().max(2000).optional().default(''),
});

export const updateDecisionSchema = z.object({
  status: z.enum(['proposed', 'accepted', 'deprecated']).optional(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  reason: z.string().max(2000).optional(),
  impact: z.string().max(2000).optional(),
});

export const createIssueSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional().default(''),
  severity: z.enum(['blocker', 'high', 'medium', 'low']).optional().default('medium'),
});

export const updateIssueSchema = z.object({
  resolved: z.boolean().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  severity: z.enum(['blocker', 'high', 'medium', 'low']).optional(),
});

export type CreateDecisionInput = z.infer<typeof createDecisionSchema>;
export type UpdateDecisionInput = z.infer<typeof updateDecisionSchema>;
export type CreateIssueInput = z.infer<typeof createIssueSchema>;
export type UpdateIssueInput = z.infer<typeof updateIssueSchema>;
