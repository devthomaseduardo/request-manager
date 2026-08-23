import type { FastifyInstance } from 'fastify';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';

import {
  assignRequestSchema,
  changeRequestStatusSchema,
  createRequestSchema,
  listRequestsQuerySchema,
  requestParamsSchema,
  updateRequestSchema,
} from './request.schema.js';
import { RequestService } from './request.service.js';

export async function requestRoutes(app: FastifyInstance) {
  const requestService = new RequestService();

  app.addHook('preHandler', authenticate);

  app.get('/', async (request) => {
    const query = listRequestsQuerySchema.parse(request.query);
    const requests = await requestService.list(query, request.user);

    return {
      requests,
    };
  });

  app.post('/', async (request, reply) => {
    const data = createRequestSchema.parse(request.body);
    const createdRequest = await requestService.create(data, request.user);

    return reply.status(201).send({
      request: createdRequest,
    });
  });

  app.get('/:id', async (request) => {
    const { id } = requestParamsSchema.parse(request.params);
    const foundRequest = await requestService.getById(id, request.user);

    return {
      request: foundRequest,
    };
  });

  app.patch('/:id', async (request) => {
    const { id } = requestParamsSchema.parse(request.params);
    const data = updateRequestSchema.parse(request.body);
    const updatedRequest = await requestService.update(id, data, request.user);

    return {
      request: updatedRequest,
    };
  });

  app.patch('/:id/assign', { preHandler: authorize(['ADMIN']) }, async (request) => {
    const { id } = requestParamsSchema.parse(request.params);
    const data = assignRequestSchema.parse(request.body);
    const updatedRequest = await requestService.assign(id, data, request.user);

    return {
      request: updatedRequest,
    };
  });

  app.patch('/:id/status', { preHandler: authorize(['ADMIN']) }, async (request) => {
    const { id } = requestParamsSchema.parse(request.params);
    const data = changeRequestStatusSchema.parse(request.body);
    const updatedRequest = await requestService.changeStatus(id, data, request.user);

    return {
      request: updatedRequest,
    };
  });

  app.get('/:id/history', async (request) => {
    const { id } = requestParamsSchema.parse(request.params);
    const history = await requestService.listHistory(id, request.user);

    return {
      history,
    };
  });
}
