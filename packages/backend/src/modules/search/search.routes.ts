import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import * as service from './search.service.js';

export async function searchRoutes(app: FastifyInstance) {
  app.get('/search', async (request: FastifyRequest<{ Querystring: { q: string; project_id?: string; type?: string } }>, _reply: FastifyReply) => {
    if (!request.query.q) {
      return { results: [], total: 0 };
    }
    return service.search(request.query.q, {
      project_id: request.query.project_id,
      type: request.query.type || 'all',
    });
  });
}
