import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createTaskSchema, updateTaskSchema } from './task.schema.js';
import * as service from './task.service.js';

export async function taskRoutes(app: FastifyInstance) {
  app.get('/projects/:id/tasks', async (request: FastifyRequest<{ Params: { id: string }; Querystring: { phase?: string; status?: string; agent_type?: string } }>, _reply: FastifyReply) => {
    const filters = {
      phase: request.query.phase ? parseInt(request.query.phase, 10) : undefined,
      status: request.query.status,
      agent_type: request.query.agent_type,
    };
    return { tasks: service.listTasks(request.params.id, filters) };
  });

  app.post('/projects/:id/tasks', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createTaskSchema.parse(request.body);
    const task = service.createTask(request.params.id, input);
    reply.status(201);
    return { task };
  });

  app.patch('/projects/:id/tasks/:taskId', async (request: FastifyRequest<{ Params: { id: string; taskId: string } }>, _reply: FastifyReply) => {
    const input = updateTaskSchema.parse(request.body);
    return { task: service.updateTask(request.params.id, request.params.taskId, input) };
  });

  app.get('/projects/:id/tasks/:taskId/dependencies', async (request: FastifyRequest<{ Params: { id: string; taskId: string } }>, _reply: FastifyReply) => {
    return service.getTaskDependencies(request.params.id, request.params.taskId);
  });

  app.delete('/projects/:id/tasks/:taskId', async (request: FastifyRequest<{ Params: { id: string; taskId: string } }>, _reply: FastifyReply) => {
    service.deleteTask(request.params.id, request.params.taskId);
    return { success: true };
  });
}
