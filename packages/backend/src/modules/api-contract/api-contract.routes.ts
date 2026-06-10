import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createApiContractSchema, updateApiContractSchema, importApiContractsSchema } from './api-contract.schema.js';
import * as service from './api-contract.service.js';

export async function apiContractRoutes(app: FastifyInstance) {
  app.get('/projects/:id/api-contracts', async (request: FastifyRequest<{ Params: { id: string } }>, _reply: FastifyReply) => {
    return { contracts: service.listContracts(request.params.id) };
  });

  app.post('/projects/:id/api-contracts', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = createApiContractSchema.parse(request.body);
    const contract = service.createContract(request.params.id, input);
    reply.status(201);
    return { contract };
  });

  app.put('/projects/:id/api-contracts/:contractId', async (request: FastifyRequest<{ Params: { id: string; contractId: string } }>, _reply: FastifyReply) => {
    const input = updateApiContractSchema.parse(request.body);
    return { contract: service.updateContract(request.params.id, request.params.contractId, input) };
  });

  app.delete('/projects/:id/api-contracts/:contractId', async (request: FastifyRequest<{ Params: { id: string; contractId: string } }>, _reply: FastifyReply) => {
    service.deleteContract(request.params.id, request.params.contractId);
    return { success: true };
  });

  app.post('/projects/:id/api-contracts/import', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const input = importApiContractsSchema.parse(request.body);
    const result = service.importContracts(request.params.id, input.contracts);
    reply.status(201);
    return result;
  });

  app.get('/projects/:id/api-contracts/export', async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const contracts = service.exportContracts(request.params.id);
    reply.header('Content-Type', 'application/json');
    reply.header('Content-Disposition', 'attachment; filename="api-contracts.json"');
    return contracts;
  });
}
