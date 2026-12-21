import {
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  ConflictException,
} from '@nestjs/common';
import {
  catalog,
  type Provider,
} from '../../ai-knowledge/providers/workspace-providers';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'node:crypto';
import { PrismaService } from '../../../database/prisma.service';
import type { AiProviderRequest } from '../../ai-knowledge/interfaces/ai-knowledge.interfaces';
import { AiProvidersService } from '../../ai-knowledge/providers/ai-providers.service';
import {
  decryptSecret,
  encryptSecret,
} from '../../github/utils/token-encryption.util';

@Injectable()
export class WorkspaceAiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly providers: AiProvidersService,
  ) {}

  private encryptionKey(
    workspaceId: string,
    ownerId: string,
    provider: Provider,
  ) {
    const master = this.config.get<string>('ai.credentialEncryptionKey');
    if (!master || master.trim().length < 32) {
      throw new ServiceUnavailableException(
        'Workspace key encryption is not configured.',
      );
    }
    return createHmac('sha256', master)
      .update(
        [
          'workspace-' + provider,
          'v1',
          workspaceId.toLowerCase(),
          ownerId,
        ].join(':'),
      )
      .digest('base64url');
  }

  private memberScope(id: string, userId: string) {
    return {
      id,
      deletedAt: null,
      status: 'ACTIVE' as const,
      members: { some: { userId } },
    };
  }

  async status(workspaceId: string, userId: string) {
    const workspace = await this.prisma.workspace.findFirst({
      where: this.memberScope(workspaceId, userId),
      select: {
        ownerId: true,
        aiCredentials: {
          select: {
            provider: true,
            ownerId: true,
            model: true,
            suffix: true,
            tokens: true,
            unmetered: true,
          },
        },
      },
    });
    if (!workspace) throw new ForbiddenException('Workspace access denied.');
    return {
      canManage: workspace.ownerId === userId,
      providers: Object.entries(catalog).map(
        ([id, [name, defaultModel, link]]) => {
          const row = workspace.aiCredentials.find(
            (r) => r.provider === id && r.ownerId === workspace.ownerId,
          );
          return {
            id,
            name,
            link,
            model: row?.model ?? defaultModel,
            connected: !!row,
            suffix: row?.suffix ?? null,
            tokens: String(row?.tokens ?? 0),
            unmetered: row?.unmetered ?? 0,
          };
        },
      ),
    };
  }

  private async requireOwner(id: string, user: string) {
    if (!(await this.status(id, user)).canManage)
      throw new ForbiddenException('Only the workspace owner can manage keys.');
  }

  async connect(
    workspaceId: string,
    userId: string,
    apiKey: string,
    provider: Provider = 'gemini',
    modelId?: string,
    account?: string,
  ) {
    await this.requireOwner(workspaceId, userId);
    const secret = this.encryptionKey(workspaceId, userId, provider);
    const model =
      provider === 'gemini'
        ? catalog.gemini[1]
        : modelId || catalog[provider][1];
    if (model.includes(apiKey)) throw new ConflictException('Invalid model');
    const deadline = Date.now() + 13000;
    await this.providers.generateWorkspace(
      provider,
      {
        systemPrompt: 'Return a JSON object only.',
        userPrompt: 'Return {"ok":true}',
        temperature: 0,
      },
      () => {
        if (Date.now() > deadline)
          throw new ServiceUnavailableException('Provider busy');
        return Promise.resolve({ key: apiKey, model, account });
      },
      true,
    );
    const plaintext =
      provider === 'cloudflare' ? account + ':' + apiKey : apiKey;
    const data = {
      ownerId: userId,
      model,
      suffix: apiKey.slice(-4),
      encryptedKey: encryptSecret(plaintext, secret),
      tokens: 0,
      unmetered: 0,
    };
    await this.prisma.workspace.update({
      where: { ...this.memberScope(workspaceId, userId), ownerId: userId },
      data: {
        aiCredentials: {
          upsert: {
            where: { workspaceId_provider: { workspaceId, provider } },
            create: { ...data, provider },
            update: data,
          },
        },
      },
      select: { id: true },
    });
    return this.status(workspaceId, userId);
  }

  async disconnect(
    workspaceId: string,
    userId: string,
    provider: Provider = 'gemini',
  ) {
    await this.requireOwner(workspaceId, userId);
    await this.prisma.workspaceAiCredential.deleteMany({
      where: {
        workspaceId,
        provider,
        ownerId: userId,
        workspace: { ownerId: userId },
      },
    });
    return this.status(workspaceId, userId);
  }

  async requireConnection(id: string, user: string, provider: Provider) {
    if (
      !(await this.status(id, user)).providers.some(
        (p) => p.id === provider && p.connected,
      )
    )
      throw new ConflictException('Workspace provider disconnected.');
  }

  async generate(
    workspaceId: string,
    userId: string,
    prompt: AiProviderRequest,
  ) {
    const provider = prompt.provider ?? 'gemini';
    let encryptedKey = '';
    const result = await this.providers.generateWorkspace(
      provider,
      prompt,
      async () => {
        const workspace = await this.prisma.workspace.findFirst({
          where: this.memberScope(workspaceId, userId),
          select: {
            ownerId: true,
            aiCredentials: {
              where: { provider },
              select: { ownerId: true, model: true, encryptedKey: true },
            },
          },
        });
        if (!workspace)
          throw new ForbiddenException('Workspace access denied.');
        const row = workspace.aiCredentials[0];
        if (!row || row.ownerId !== workspace.ownerId)
          throw new ConflictException('Workspace provider disconnected.');
        encryptedKey = row.encryptedKey;
        try {
          const plaintext = decryptSecret(
            row.encryptedKey,
            this.encryptionKey(workspaceId, row.ownerId, provider),
          );
          const [account, key] =
            provider === 'cloudflare'
              ? plaintext.split(':')
              : [undefined, plaintext];
          return { key, account, model: row.model };
        } catch {
          throw new ServiceUnavailableException(
            'Ask the owner to reconnect this provider.',
          );
        }
      },
    );
    const tokens = result.tokens;
    // A response from a replaced key must never count against its successor.
    await this.prisma.workspaceAiCredential.updateMany({
      where: { workspaceId, provider, encryptedKey },
      data:
        tokens !== undefined && Number.isSafeInteger(tokens) && tokens >= 0
          ? { tokens: { increment: tokens } }
          : { unmetered: { increment: 1 } },
    });
    return { ...result, fallbackUsed: false, allCloudProvidersFailed: false };
  }
}
