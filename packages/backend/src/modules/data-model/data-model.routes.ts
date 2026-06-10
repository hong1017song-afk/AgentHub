import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createEntitySchema, updateEntitySchema, createRelationSchema } from './data-model.schema.js';
import * as service from './data-model.service.js';

export async function dataModelRoutes(app: FastifyInstance) {
  app.get('/projects/:id/data-models', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return service.listEntities(request.params.id);
  });

  app.post('/projects/:id/data-models/entities', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createEntitySchema.parse(request.body);
    const entity = service.createEntity(request.params.id, input);
    reply.status(201);
    return { entity };
  });

  app.put('/projects/:id/data-models/entities/:entityId', async (request: FastifyRequest<{ Params: { id: string; entityId: string } }>, _reply: FastifyReply) => {
    const input = updateEntitySchema.parse(request.body);
    return { entity: service.updateEntity(request.params.id, request.params.entityId, input) };
  });

  app.delete('/projects/:id/data-models/entities/:entityId', async (request: FastifyRequest<{ Params: { id: string; entityId: string } }>, _reply: FastifyReply) => {
    service.deleteEntity(request.params.id, request.params.entityId);
    return { success: true };
  });

  app.post('/projects/:id/data-models/relations', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createRelationSchema.parse(request.body);
    const relation = service.createRelation(request.params.id, input);
    reply.status(201);
    return { relation };
  });

  app.delete('/projects/:id/data-models/relations/:relationId', async (request: FastifyRequest<{ Params: { id: string; relationId: string } }>, _reply: FastifyReply) => {
    service.deleteRelation(request.params.id, request.params.relationId);
    return { success: true };
  });
}
