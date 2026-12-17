import { Injectable, Logger } from '@nestjs/common';
import { JobStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import {
  AdminAuditLogItemDto,
  AdminJobItemDto,
  AdminJobStatsDto,
  AdminOverviewDto,
  AdminWorkspaceItemDto,
  PaginatedAdminJobsDto,
  PaginatedAdminWorkspacesDto,
  PaginatedAuditLogDto,
} from './dto';
import {
  AdminAuditLogQueryDto,
  AdminJobsQueryDto,
  AdminPaginationQueryDto,
} from './dto/admin-query.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(private readonly prisma: PrismaService) {}

  // =========================================================================
  // Platform Overview
  // =========================================================================

  async getPlatformOverview(): Promise<AdminOverviewDto> {
    this.logger.log('Admin: fetching platform overview');

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalUsers,
      totalWorkspaces,
      totalRepositories,
      totalJobs,
      totalKnowledgeChunks,
      totalConversations,
      activeUsersLast30Days,
    ] = await this.prisma.$transaction([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.workspace.count({ where: { deletedAt: null } }),
      this.prisma.repository.count({ where: { deletedAt: null } }),
      this.prisma.backgroundJob.count(),
      this.prisma.knowledgeChunk.count(),
      this.prisma.conversation.count(),
      this.prisma.user.count({
        where: {
          deletedAt: null,
          lastLoginAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);

    return {
      totalUsers,
      totalWorkspaces,
      totalRepositories,
      totalJobs,
      totalKnowledgeChunks,
      totalConversations,
      activeUsersLast30Days,
      generatedAt: new Date(),
    };
  }

  // =========================================================================
  // Platform Workspaces
  // =========================================================================

  async getPlatformWorkspaces(
    query: AdminPaginationQueryDto,
    operatorId: string,
  ): Promise<PaginatedAdminWorkspacesDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, workspaces] = await this.prisma.$transaction([
      this.prisma.workspace.count({ where: { deletedAt: null } }),
      this.prisma.workspace.findMany({
        where: { deletedAt: null },
        include: {
          members: {
            where: { userId: operatorId },
            select: { role: true },
            take: 1,
          },
          owner: {
            select: { email: true },
          },
          _count: {
            select: {
              members: true,
              repositories: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data: AdminWorkspaceItemDto[] = workspaces.map((ws) => ({
      id: ws.id,
      name: ws.name,
      slug: ws.slug,
      description: ws.description,
      status: ws.status,
      role: ws.ownerId === operatorId ? 'OWNER' : (ws.members[0]?.role ?? null),
      ownerId: ws.ownerId,
      ownerEmail: ws.owner?.email ?? null,
      memberCount: ws._count?.members ?? 0,
      repositoryCount: ws._count?.repositories ?? 0,
      createdAt: ws.createdAt,
      updatedAt: ws.updatedAt,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  // =========================================================================
  // Platform Job Statistics
  // =========================================================================

  async getPlatformJobStats(): Promise<AdminJobStatsDto> {
    const statusCounts = await this.prisma.backgroundJob.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    const counts: Record<string, number> = {};
    for (const row of statusCounts) {
      counts[row.status] = row._count.id;
    }

    const totalJobs = Object.values(counts).reduce((a, b) => a + b, 0);

    return {
      totalJobs,
      pendingJobs: counts[JobStatus.PENDING] ?? 0,
      queuedJobs: counts[JobStatus.QUEUED] ?? 0,
      runningJobs: counts[JobStatus.RUNNING] ?? 0,
      completedJobs: counts[JobStatus.COMPLETED] ?? 0,
      failedJobs: counts[JobStatus.FAILED] ?? 0,
      cancelledJobs: counts[JobStatus.CANCELLED] ?? 0,
      retryingJobs: counts[JobStatus.RETRYING] ?? 0,
      generatedAt: new Date(),
    };
  }

  // =========================================================================
  // Platform Jobs List
  // =========================================================================

  async getPlatformJobs(
    query: AdminJobsQueryDto,
  ): Promise<PaginatedAdminJobsDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BackgroundJobWhereInput = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.workspaceId) {
      where.workspaceId = query.workspaceId;
    }

    const [total, jobs] = await this.prisma.$transaction([
      this.prisma.backgroundJob.count({ where }),
      this.prisma.backgroundJob.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data: AdminJobItemDto[] = jobs.map((job) => ({
      id: job.id,
      name: job.jobType,
      status: job.status,
      workspaceId: job.workspaceId,
      errorMessage: job.errorMessage,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      createdAt: job.createdAt,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  // =========================================================================
  // Platform Audit Logs
  // =========================================================================

  async getPlatformAuditLogs(
    query: AdminAuditLogQueryDto,
  ): Promise<PaginatedAuditLogDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {};
    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.workspaceId) {
      where.workspaceId = query.workspaceId;
    }
    if (query.action) {
      where.action = { contains: query.action, mode: 'insensitive' };
    }

    const [total, logs] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        include: {
          user: {
            select: { email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const data: AdminAuditLogItemDto[] = logs.map((log) => ({
      id: log.id,
      userId: log.userId,
      userEmail: log.user?.email ?? null,
      workspaceId: log.workspaceId,
      action: log.action,
      resourceType: log.entityType,
      resourceId: log.entityId,
      ipAddress: log.ipAddress,
      metadata: log.metadata as Record<string, unknown> | null,
      createdAt: log.createdAt,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }
}
