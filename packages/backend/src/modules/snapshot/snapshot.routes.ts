import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import * as service from './snapshot.service.js';

export async function snapshotRoutes(app: FastifyInstance) {
  app.get('/projects/:id/snapshots/latest', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    const snapshot = service.getLatestSnapshot(request.params.id);
    return { snapshot };
  });

  app.post('/projects/:id/snapshots', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const snapshot = service.generateSnapshot(request.params.id);
    reply.status(201);
    return { snapshot };
  });

  app.get('/projects/:id/snapshots', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return { snapshots: service.listSnapshots(request.params.id) };
  });

  app.get('/projects/:id/snapshots/export', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const result = service.exportSnapshot(request.params.id);
    if (!result) {
      reply.status(404);
      return { error: { code: 'NOT_FOUND', message: 'No snapshot available' } };
    }
    reply.header('Content-Type', 'application/json');
    reply.header('Content-Disposition', 'attachment; filename="snapshot.json"');
    return JSON.parse(result.json);
  });
}
