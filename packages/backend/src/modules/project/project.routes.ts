import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createProjectSchema, updateProjectSchema } from './project.schema.js';
import * as service from './project.service.js';

export async function projectRoutes(app: FastifyInstance) {
  app.get('/projects', async (request: FastifyRequest<{ Querystring: { status?: string } }>, _reply: FastifyReply) => {
    return { projects: service.listProjects(request.query.status) };
  });

  app.post('/projects', async (request: FastifyRequest, reply: FastifyReply) => {
    const input = createProjectSchema.parse(request.body);
    const project = service.createProject(input);
    reply.status(201);
    return { project };
  });

  app.get('/projects/:id', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return service.getProjectContext(request.params.id);
  });

  app.patch('/projects/:id', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    const input = updateProjectSchema.parse(request.body);
    return { project: service.updateProject(request.params.id, input) };
  });

  app.delete('/projects/:id', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    service.deleteProject(request.params.id);
    return { success: true };
  });
}
