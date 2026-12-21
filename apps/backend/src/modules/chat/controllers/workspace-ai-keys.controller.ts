import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { providerId } from '../../ai-knowledge/providers/workspace-providers';
import { IsString, Matches, IsOptional } from 'class-validator';
import { CurrentDeveloper } from '../../identity/decorators/current-developer.decorator';
import type { AuthenticatedDeveloper } from '../../identity/entities/authenticated-developer.entity';
import { WorkspaceAiKeysService } from '../services/workspace-ai-keys.service';

export class ConnectProviderDto {
  @ApiProperty({ writeOnly: true, format: 'password' })
  @IsString()
  @Matches(/^[A-Za-z0-9_.-]{16,512}$/, {
    message: 'Enter a valid provider API key.',
  })
  apiKey!: string;
  @IsOptional() @Matches(/^[a-zA-Z0-9@._:/+-]{1,128}$/) model?: string;
  @IsOptional() @Matches(/^[a-fA-F0-9]{32}$/) account?: string;
}

@ApiTags('chat')
@ApiBearerAuth('JWT')
@Controller({ path: 'workspaces/:workspaceId/ai-keys', version: '1' })
export class WorkspaceAiKeysController {
  constructor(private readonly keys: WorkspaceAiKeysService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  status(
    @Param('workspaceId', ParseUUIDPipe) id: string,
    @CurrentDeveloper() developer: AuthenticatedDeveloper,
  ) {
    return this.keys.status(id, developer.id);
  }

  @Put(':provider')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  connect(
    @Param('provider') provider: string,
    @Param('workspaceId', ParseUUIDPipe) id: string,
    @CurrentDeveloper() developer: AuthenticatedDeveloper,
    @Body() dto: ConnectProviderDto,
  ) {
    return this.keys.connect(
      id,
      developer.id,
      dto.apiKey,
      providerId(provider),
      dto.model,
      dto.account,
    );
  }

  @Delete(':provider')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  disconnect(
    @Param('provider') provider: string,
    @Param('workspaceId', ParseUUIDPipe) id: string,
    @CurrentDeveloper() developer: AuthenticatedDeveloper,
  ) {
    return this.keys.disconnect(id, developer.id, providerId(provider));
  }
}
