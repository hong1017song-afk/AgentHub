import { z } from 'zod';

export const createApiContractSchema = z.object({
  name: z.string().min(1).max(200),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  path: z.string().min(1),
  request_schema: z.record(z.unknown()).optional().default({}),
  response_schema: z.record(z.unknown()).optional().default({}),
  error_codes: z.array(z.string()).optional().default([]),
  caller: z.string().max(200).optional().default(''),
});

export const updateApiContractSchema = createApiContractSchema.partial();

export const importApiContractsSchema = z.object({
  contracts: z.array(createApiContractSchema).min(1),
});

export type CreateApiContractInput = z.infer<typeof createApiContractSchema>;
export type UpdateApiContractInput = z.infer<typeof updateApiContractSchema>;
