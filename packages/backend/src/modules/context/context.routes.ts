import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createModuleSchema, updateModuleSchema, writeChangesSchema } from './context.schema.js';
import * as service from './context.service.js';
import { getProjectContext } from '../project/project.service.js';

export async function contextRoutes(app: FastifyInstance) {
  app.get('/projects/:id/context', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return getProjectContext(request.params.id);
  });

  app.post('/projects/:id/context/modules', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createModuleSchema.parse(request.body);
    const module = service.createModule(request.params.id, input);
    reply.status(201);
    return { module };
  });

  app.put('/projects/:id/context/modules/:moduleId', async (request: FastifyRequest<{ Params: { id: string; moduleId: string } }>, _reply: FastifyReply) => {
    const input = updateModuleSchema.parse(request.body);
    return { module: service.updateModule(request.params.id, request.params.moduleId, input) };
  });

  app.post('/projects/:id/context/changes', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = writeChangesSchema.parse(request.body);
    const result = service.writeFileChanges(request.params.id, input);
    reply.status(201);
    return result;
  });
}
