import type { Prisma, RequestStatus } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { AuthenticatedUser } from '../../shared/types/auth.js';

import type {
  AssignRequestInput,
  ChangeRequestStatusInput,
  CreateRequestInput,
  ListRequestsQuery,
  UpdateRequestInput,
} from './request.schema.js';

const userSummarySelect = {
  id: true,
  name: true,
  email: true,
  role: true,
} satisfies Prisma.UserSelect;

const requestListInclude = {
  createdBy: {
    select: userSummarySelect,
  },
  assignedTo: {
    select: userSummarySelect,
  },
} satisfies Prisma.RequestInclude;

const requestDetailInclude = {
  ...requestListInclude,
  history: {
    orderBy: {
      createdAt: 'asc',
    },
    include: {
      actor: {
        select: userSummarySelect,
      },
    },
  },
} satisfies Prisma.RequestInclude;

type RequestWithRelations = Prisma.RequestGetPayload<{
  include: typeof requestDetailInclude;
}>;

export const allowedStatusTransitions: Record<RequestStatus, readonly RequestStatus[]> = {
  OPEN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['RESOLVED', 'OPEN', 'CANCELLED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  CANCELLED: [],
};

export class RequestService {
  async list(query: ListRequestsQuery, actor: AuthenticatedUser) {
    const where: Prisma.RequestWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.priority) {
      where.priority = query.priority;
    }

    if (actor.role !== 'ADMIN' || query.mine) {
      where.OR = [{ createdById: actor.sub }, { assignedToId: actor.sub }];
    }

    const requests = await prisma.request.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      include: requestListInclude,
    });

    return requests;
  }

  async create(data: CreateRequestInput, actor: AuthenticatedUser) {
    if (data.assignedToId) {
      this.ensureAdmin(actor);
      await this.ensureUserExists(data.assignedToId);
    }

    const request = await prisma.$transaction(async (transaction) => {
      const created = await transaction.request.create({
        data: {
          title: data.title,
          description: data.description,
          priority: data.priority,
          createdById: actor.sub,
          ...(data.assignedToId && {
            assignedToId: data.assignedToId,
          }),
        },
      });

      await transaction.requestHistory.create({
        data: {
          requestId: created.id,
          actorId: actor.sub,
          toStatus: created.status,
          note: 'Request created.',
        },
      });

      return transaction.request.findUniqueOrThrow({
        where: {
          id: created.id,
        },
        include: requestDetailInclude,
      });
    });

    return request;
  }

  async getById(id: string, actor: AuthenticatedUser) {
    const request = await this.findExistingRequest(id);

    this.ensureCanRead(request, actor);

    return request;
  }

  async update(id: string, data: UpdateRequestInput, actor: AuthenticatedUser) {
    const request = await this.findExistingRequest(id);

    this.ensureCanManageContent(request, actor);

    if (request.status === 'CLOSED' || request.status === 'CANCELLED') {
      throw new AppError('REQUEST_LOCKED', 409, 'Closed or cancelled requests cannot be edited.');
    }

    const updateData: Prisma.RequestUpdateInput = {};

    if (data.title !== undefined) {
      updateData.title = data.title;
    }

    if (data.description !== undefined) {
      updateData.description = data.description;
    }

    if (data.priority !== undefined) {
      updateData.priority = data.priority;
    }

    return prisma.request.update({
      where: {
        id,
      },
      data: updateData,
      include: requestDetailInclude,
    });
  }

  async assign(id: string, data: AssignRequestInput, actor: AuthenticatedUser) {
    this.ensureAdmin(actor);
    await this.findExistingRequest(id);

    if (data.assignedToId) {
      await this.ensureUserExists(data.assignedToId);
    }

    return prisma.request.update({
      where: {
        id,
      },
      data: {
        assignedTo: data.assignedToId
          ? {
              connect: {
                id: data.assignedToId,
              },
            }
          : {
              disconnect: true,
            },
      },
      include: requestDetailInclude,
    });
  }

  async changeStatus(id: string, data: ChangeRequestStatusInput, actor: AuthenticatedUser) {
    this.ensureAdmin(actor);

    const request = await this.findExistingRequest(id);

    if (request.status === data.status) {
      throw new AppError('REQUEST_STATUS_UNCHANGED', 409, 'Request already has this status.');
    }

    const allowedNextStatuses = allowedStatusTransitions[request.status];

    if (!allowedNextStatuses.includes(data.status)) {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        409,
        `Request cannot move from ${request.status} to ${data.status}.`,
        {
          from: request.status,
          to: data.status,
          allowed: allowedNextStatuses,
        },
      );
    }

    const closedAt = this.isFinalStatus(data.status) ? new Date() : null;

    return prisma.$transaction(async (transaction) => {
      await transaction.request.update({
        where: {
          id,
        },
        data: {
          status: data.status,
          closedAt,
        },
      });

      await transaction.requestHistory.create({
        data: {
          requestId: id,
          actorId: actor.sub,
          fromStatus: request.status,
          toStatus: data.status,
          ...(data.note && {
            note: data.note,
          }),
        },
      });

      return transaction.request.findUniqueOrThrow({
        where: {
          id,
        },
        include: requestDetailInclude,
      });
    });
  }

  async listHistory(id: string, actor: AuthenticatedUser) {
    const request = await this.getById(id, actor);

    return request.history;
  }

  private async findExistingRequest(id: string): Promise<RequestWithRelations> {
    const request = await prisma.request.findUnique({
      where: {
        id,
      },
      include: requestDetailInclude,
    });

    if (!request) {
      throw new AppError('REQUEST_NOT_FOUND', 404, 'Request was not found.');
    }

    return request;
  }

  private async ensureUserExists(id: string) {
    const user = await prisma.user.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!user) {
      throw new AppError('ASSIGNEE_NOT_FOUND', 404, 'Assigned user was not found.');
    }
  }

  private ensureCanRead(request: RequestWithRelations, actor: AuthenticatedUser) {
    if (actor.role === 'ADMIN') {
      return;
    }

    if (request.createdById === actor.sub || request.assignedToId === actor.sub) {
      return;
    }

    throw new AppError('FORBIDDEN', 403, 'You do not have permission to access this request.');
  }

  private ensureCanManageContent(request: RequestWithRelations, actor: AuthenticatedUser) {
    if (actor.role === 'ADMIN' || request.createdById === actor.sub) {
      return;
    }

    throw new AppError('FORBIDDEN', 403, 'You do not have permission to edit this request.');
  }

  private ensureAdmin(actor: AuthenticatedUser) {
    if (actor.role !== 'ADMIN') {
      throw new AppError('FORBIDDEN', 403, 'Only administrators can perform this action.');
    }
  }

  private isFinalStatus(status: RequestStatus) {
    return status === 'CLOSED' || status === 'CANCELLED';
  }
}
