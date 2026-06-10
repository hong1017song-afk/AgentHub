import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { getGlobalDb, dbGet } from '../dal/database.js';

export function errorHandler(error: FastifyError, _request: FastifyRequest, reply: FastifyReply) {
  const statusCode = error.statusCode || 500;
  reply.status(statusCode).send({
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message: error.message || 'Internal server error',
    },
  });
}

export function notFound(entity: string): never {
  const error = new Error(`${entity} not found`) as FastifyError;
  error.statusCode = 404;
  error.code = 'NOT_FOUND';
  throw error;
}

export function badRequest(message: string): never {
  const error = new Error(message) as FastifyError;
  error.statusCode = 400;
  error.code = 'BAD_REQUEST';
  throw error;
}

export function conflict(message: string): never {
  const error = new Error(message) as FastifyError;
  error.statusCode = 409;
  error.code = 'CONFLICT';
  throw error;
}

export function dependencyNotMet(message: string): never {
  const error = new Error(message) as FastifyError;
  error.statusCode = 400;
  error.code = 'DEPENDENCY_NOT_MET';
  throw error;
}

export function withProjectAccess(projectId: string): void {
  const project = dbGet(getGlobalDb(), 'SELECT id FROM projects WHERE id = ?', [projectId]);
  if (!project) {
    notFound('Project');
  }
}
