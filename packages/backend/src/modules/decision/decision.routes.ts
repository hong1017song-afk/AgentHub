import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createDecisionSchema, updateDecisionSchema, createIssueSchema, updateIssueSchema } from './decision.schema.js';
import * as service from './decision.service.js';

export async function decisionRoutes(app: FastifyInstance) {
  app.get('/projects/:id/decisions', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return { decisions: service.listDecisions(request.params.id) };
  });

  app.post('/projects/:id/decisions', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createDecisionSchema.parse(request.body);
    const decision = service.createDecision(request.params.id, input);
    reply.status(201);
    return { decision };
  });

  app.patch('/projects/:id/decisions/:decisionId', async (request: FastifyRequest<{ Params: { id: string; decisionId: string } }>, _reply: FastifyReply) => {
    const input = updateDecisionSchema.parse(request.body);
    return { decision: service.updateDecision(request.params.id, request.params.decisionId, input) };
  });

  app.get('/projects/:id/issues', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return { issues: service.listOpenIssues(request.params.id) };
  });

  app.post('/projects/:id/issues', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createIssueSchema.parse(request.body);
    const issue = service.createIssue(request.params.id, input);
    reply.status(201);
    return { issue };
  });

  app.patch('/projects/:id/issues/:issueId', async (request: FastifyRequest<{ Params: { id: string; issueId: string } }>, _reply: FastifyReply) => {
    const input = updateIssueSchema.parse(request.body);
    return { issue: service.updateIssue(request.params.id, request.params.issueId, input) };
  });
}
