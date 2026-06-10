import Fastify from 'fastify';
import cors from '@fastify/cors';
import { initDatabase, closeDatabase } from './dal/database.js';
import { projectRoutes } from './modules/project/project.routes.js';
import { agentRoutes } from './modules/agent/agent.routes.js';
import { contextRoutes } from './modules/context/context.routes.js';
import { apiContractRoutes } from './modules/api-contract/api-contract.routes.js';
import { dataModelRoutes } from './modules/data-model/data-model.routes.js';
import { taskRoutes } from './modules/task/task.routes.js';
import { decisionRoutes } from './modules/decision/decision.routes.js';
import { snapshotRoutes } from './modules/snapshot/snapshot.routes.js';
import { searchRoutes } from './modules/search/search.routes.js';
import { errorHandler } from './middleware/error-handler.js';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true });

app.setErrorHandler(errorHandler);

app.addHook('onReady', async () => {
  await initDatabase();
});

app.addHook('onClose', () => {
  closeDatabase();
});

await app.register(projectRoutes, { prefix: '/api/v1' });
await app.register(agentRoutes, { prefix: '/api/v1' });
await app.register(contextRoutes, { prefix: '/api/v1' });
await app.register(apiContractRoutes, { prefix: '/api/v1' });
await app.register(dataModelRoutes, { prefix: '/api/v1' });
await app.register(taskRoutes, { prefix: '/api/v1' });
await app.register(decisionRoutes, { prefix: '/api/v1' });
await app.register(snapshotRoutes, { prefix: '/api/v1' });
await app.register(searchRoutes, { prefix: '/api/v1' });

app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

const PORT = parseInt(process.env.PORT || '3001', 10);

try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
  app.log.info(`AgentHub Backend running on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

export { app };
