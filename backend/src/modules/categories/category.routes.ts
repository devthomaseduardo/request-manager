import type { FastifyInstance } from 'fastify';

import { authenticate } from '../../middlewares/authenticate';
import { authorize } from '../../middlewares/authorize';

import { createCategorySchema, updateCategorySchema } from './category.schema';

import { CategoryService } from './category.service';

export async function categoryRoutes(app: FastifyInstance) {
  const categoryService = new CategoryService();

  app.get(
    '/',
    {
      preHandler: authenticate,
    },
    async (_request, reply) => {
      const categories = await categoryService.list();

      return reply.status(200).send(categories);
    },
  );

  app.post(
    '/',
    {
      preHandler: [authenticate, authorize(['ADMIN'])],
    },
    async (request, reply) => {
      const result = createCategorySchema.safeParse(request.body);

      if (!result.success) {
        return reply.status(400).send({
          message: 'Dados inválidos',
          errors: result.error.flatten().fieldErrors,
        });
      }

      try {
        const category = await categoryService.create(result.data);

        return reply.status(201).send(category);
      } catch (error) {
        if (error instanceof Error && error.message === 'CATEGORY_ALREADY_EXISTS') {
          return reply.status(409).send({
            message: 'Categoria já existe',
          });
        }

        request.log.error(error);

        return reply.status(500).send({
          message: 'Erro interno do servidor',
        });
      }
    },
  );

  app.patch(
    '/:id',
    {
      preHandler: [authenticate, authorize(['ADMIN'])],
    },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      const result = updateCategorySchema.safeParse(request.body);

      if (!result.success) {
        return reply.status(400).send({
          message: 'Dados inválidos',
          errors: result.error.flatten().fieldErrors,
        });
      }

      try {
        const category = await categoryService.update(id, result.data);

        return reply.status(200).send(category);
      } catch (error) {
        if (error instanceof Error && error.message === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send({
            message: 'Categoria não encontrada',
          });
        }

        request.log.error(error);

        return reply.status(500).send({
          message: 'Erro interno do servidor',
        });
      }
    },
  );

  app.delete(
    '/:id',
    {
      preHandler: [authenticate, authorize(['ADMIN'])],
    },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      try {
        await categoryService.delete(id);

        return reply.status(204).send();
      } catch (error) {
        if (error instanceof Error && error.message === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send({
            message: 'Categoria não encontrada',
          });
        }

        request.log.error(error);

        return reply.status(500).send({
          message: 'Erro interno do servidor',
        });
      }
    },
  );
}
