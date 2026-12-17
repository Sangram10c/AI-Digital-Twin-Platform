import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

// ===================================================
// Platform Overview DTO
// ===================================================
export class AdminOverviewDto {
  @ApiProperty({ description: 'Total registered users on the platform' })
  totalUsers!: number;

  @ApiProperty({ description: 'Total workspaces (all statuses)' })
  totalWorkspaces!: number;

  @ApiProperty({ description: 'Total connected repositories' })
  totalRepositories!: number;

  @ApiProperty({ description: 'Total background jobs (all statuses)' })
  totalJobs!: number;

  @ApiProperty({ description: 'Total knowledge chunks indexed' })
  totalKnowledgeChunks!: number;

  @ApiProperty({ description: 'Total conversations' })
  totalConversations!: number;

  @ApiProperty({ description: 'Active users in last 30 days' })
  activeUsersLast30Days!: number;

  @ApiProperty({ description: 'Timestamp when this overview was generated' })
  generatedAt!: Date;
}

// ===================================================
// Admin Workspace DTO
// ===================================================
export class AdminWorkspaceItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  slug!: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  ownerId!: string;
  @ApiProperty({ type: String, nullable: true }) role!: string | null;

  @ApiPropertyOptional()
  ownerEmail?: string | null;

  @ApiProperty()
  memberCount!: number;

  @ApiProperty()
  repositoryCount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PaginatedAdminWorkspacesDto {
  @ApiProperty({ type: [AdminWorkspaceItemDto] })
  data!: AdminWorkspaceItemDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

// ===================================================
// Admin Jobs DTO
// ===================================================
export class AdminJobStatsDto {
  @ApiProperty()
  totalJobs!: number;

  @ApiProperty()
  pendingJobs!: number;

  @ApiProperty()
  queuedJobs!: number;

  @ApiProperty()
  runningJobs!: number;

  @ApiProperty()
  completedJobs!: number;

  @ApiProperty()
  failedJobs!: number;

  @ApiProperty()
  cancelledJobs!: number;

  @ApiProperty()
  retryingJobs!: number;

  @ApiProperty()
  generatedAt!: Date;
}

export class AdminJobItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  status!: string;

  @ApiPropertyOptional()
  workspaceId?: string | null;

  @ApiPropertyOptional()
  errorMessage?: string | null;

  @ApiPropertyOptional()
  startedAt?: Date | null;

  @ApiPropertyOptional()
  completedAt?: Date | null;

  @ApiProperty()
  createdAt!: Date;
}

export class PaginatedAdminJobsDto {
  @ApiProperty({ type: [AdminJobItemDto] })
  data!: AdminJobItemDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

// ===================================================
// Admin Audit Log DTO
// ===================================================
export class AdminAuditLogItemDto {
  @ApiProperty()
  id!: string;

  @ApiPropertyOptional()
  userId?: string | null;

  @ApiPropertyOptional()
  userEmail?: string | null;

  @ApiPropertyOptional()
  workspaceId?: string | null;

  @ApiProperty()
  action!: string;

  @ApiPropertyOptional()
  resourceType?: string | null;

  @ApiPropertyOptional()
  resourceId?: string | null;

  @ApiPropertyOptional()
  ipAddress?: string | null;

  @ApiPropertyOptional()
  metadata?: Record<string, unknown> | null;

  @ApiProperty()
  createdAt!: Date;
}

export class PaginatedAuditLogDto {
  @ApiProperty({ type: [AdminAuditLogItemDto] })
  data!: AdminAuditLogItemDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
