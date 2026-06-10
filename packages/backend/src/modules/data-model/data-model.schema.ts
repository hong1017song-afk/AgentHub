import { z } from 'zod';

export const fieldDefinitionSchema = z.object({
  name: z.string().min(1).max(100),
  field_type: z.string().min(1),
  constraints: z.array(z.string()).optional().default([]),
  is_primary_key: z.number().optional().default(0),
  is_foreign_key: z.number().optional().default(0),
  fk_reference: z.string().nullable().optional().default(null),
  order_index: z.number().optional().default(0),
});

export const createEntitySchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional().default(''),
  fields: z.array(fieldDefinitionSchema).optional().default([]),
});

export const updateEntitySchema = createEntitySchema.partial();

export const createRelationSchema = z.object({
  source_entity_id: z.string().min(1),
  target_entity_id: z.string().min(1),
  relation_type: z.enum(['one_to_one', 'one_to_many', 'many_to_many']),
  description: z.string().max(500).optional().default(''),
});

export type CreateEntityInput = z.infer<typeof createEntitySchema>;
export type UpdateEntityInput = z.infer<typeof updateEntitySchema>;
export type CreateRelationInput = z.infer<typeof createRelationSchema>;
