import { z } from 'zod';

export const createAgentSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['cursor', 'codex', 'claude-code', 'antigravity', 'custom']),
  description: z.string().max(500).optional().default(''),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;
