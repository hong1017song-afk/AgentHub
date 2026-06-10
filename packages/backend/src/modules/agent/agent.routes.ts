import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createAgentSchema } from './agent.schema.js';
import * as service from './agent.service.js';

export async function agentRoutes(app: FastifyInstance) {
  app.get('/agents', async (_request: FastifyRequest, _reply: FastifyReply) => {
    const agents = service.listAgents();
    const stats = service.getAgentActivityStats();
    return { agents, activity: stats };
  });

  app.post('/agents', async (request: FastifyRequest, reply: FastifyReply) => {
    const input = createAgentSchema.parse(request.body);
    const agent = service.createAgent(input);
    reply.status(201);
    return { agent };
  });

  app.get('/agents/:id/runs', async (request: FastifyRequest<{ Params: { id: string }; Querystring: { project_id?: string } }>, _reply: FastifyReply) => {
    return { runs: service.listAgentRuns(request.params.id, request.query.project_id) };
  });
}
