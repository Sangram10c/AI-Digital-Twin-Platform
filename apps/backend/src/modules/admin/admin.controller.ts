import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentDeveloper } from '../identity/decorators/current-developer.decorator';
import type { AuthenticatedDeveloper } from '../identity/entities/authenticated-developer.entity';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { HealthService } from '../health/health.service';
import { UsersService } from '../users/users.service';
import { ListUsersQueryDto, PaginatedUsersResponseDto } from '../users/dto';
import { AnalyticsService } from '../analytics/analytics.service';
import { AdminService } from './admin.service';
import {
  AdminJobStatsDto,
  AdminOverviewDto,
  PaginatedAdminJobsDto,
  PaginatedAdminWorkspacesDto,
  PaginatedAuditLogDto,
} from './dto';
import {
  AdminAuditLogQueryDto,
  AdminJobsQueryDto,
  AdminPaginationQueryDto,
} from './dto/admin-query.dto';

/**
 * AdminController
 *
 * All endpoints require the ADMIN platform role.
 * The RolesGuard verifies the role from the JWT — frontend guards are UX-only.
 *
 * Authorization is enforced at the class level; no individual endpoint is public.
 */
@ApiTags('admin')
@ApiBearerAuth('JWT')
@Controller({ path: 'admin', version: '1' })
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly usersService: UsersService,
    private readonly analyticsService: AnalyticsService,
    private readonly healthService: HealthService,
  ) {}

  // =========================================================================
  // Platform Overview
  // =========================================================================

  @Get('overview')
  @ApiOperation({ summary: 'Get platform-wide counts and KPIs (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Platform overview statistics',
    type: AdminOverviewDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getOverview(): Promise<AdminOverviewDto> {
    return this.adminService.getPlatformOverview();
  }

  // =========================================================================
  // Users
  // =========================================================================

  @Get('users')
  @ApiOperation({ summary: 'List all platform users (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of users',
    type: PaginatedUsersResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getUsers(
    @Query() query: ListUsersQueryDto,
  ): Promise<PaginatedUsersResponseDto> {
    const result = await this.usersService.findAll(query);
    return result;
  }

  // =========================================================================
  // Workspaces
  // =========================================================================

  @Get('workspaces')
  @ApiOperation({ summary: 'List all platform workspaces (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of all workspaces',
    type: PaginatedAdminWorkspacesDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getWorkspaces(
    @CurrentDeveloper() user: AuthenticatedDeveloper,
    @Query() query: AdminPaginationQueryDto,
  ): Promise<PaginatedAdminWorkspacesDto> {
    return this.adminService.getPlatformWorkspaces(query, user.id);
  }

  // =========================================================================
  // Background Jobs
  // =========================================================================

  @Get('jobs')
  @ApiOperation({
    summary: 'Get background job statistics across all workspaces (Admin only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Job statistics by status',
    type: AdminJobStatsDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getJobStats(): Promise<AdminJobStatsDto> {
    return this.adminService.getPlatformJobStats();
  }

  @Get('jobs/list')
  @ApiOperation({
    summary: 'List background jobs with optional filters (Admin only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of background jobs',
    type: PaginatedAdminJobsDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getJobsList(
    @Query() query: AdminJobsQueryDto,
  ): Promise<PaginatedAdminJobsDto> {
    return this.adminService.getPlatformJobs(query);
  }

  // =========================================================================
  // AI Provider Metrics (delegates to existing AnalyticsService)
  // =========================================================================

  @Get('providers')
  @ApiOperation({
    summary: 'Get platform-wide AI provider metrics (Admin only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Platform analytics including provider usage',
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getProviders() {
    return this.analyticsService.getPlatform();
  }

  // =========================================================================
  // Audit Logs
  // =========================================================================

  @Get('audit-logs')
  @ApiOperation({ summary: 'Get platform audit logs (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated audit log',
    type: PaginatedAuditLogDto,
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getAuditLogs(
    @Query() query: AdminAuditLogQueryDto,
  ): Promise<PaginatedAuditLogDto> {
    return this.adminService.getPlatformAuditLogs(query);
  }

  // =========================================================================
  // System Health (delegates to existing HealthService)
  // =========================================================================

  @Get('health')
  @ApiOperation({ summary: 'Get system health status (Admin only)' })
  @ApiResponse({
    status: 200,
    description: 'System health and readiness report',
  })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Admin role required' })
  async getHealth() {
    return this.healthService.getHealth();
  }
}
