import {
  ForbiddenException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { validateSync } from 'class-validator';
import { PrismaService } from '../../../database/prisma.service';
import { AiProvidersService } from '../../ai-knowledge/providers/ai-providers.service';
import { AiProviderRateLimiterService } from '../../ai-knowledge/providers/ai-provider-rate-limiter.service';
import { ConnectProviderDto } from '../controllers/workspace-ai-keys.controller';
import { WorkspaceAiKeysService } from './workspace-ai-keys.service';

describe('Workspace Gemini', () => {
  const apiKey = 'test-credential-for-gemini-only';
  const prompt = {
    systemPrompt: 'system',
    userPrompt: 'private workspace prompt',
  };
  const findFirst = jest.fn();
  const update = jest.fn<
    void,
    [
      {
        data: {
          aiCredentials: {
            upsert: { create: { ownerId: string; encryptedKey: string } };
          };
        };
      },
    ]
  >();
  const updateMany = jest.fn();
  const deleteMany = jest.fn();
  let service: WorkspaceAiKeysService;
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let config: ConfigService;

  beforeEach(() => {
    jest.resetAllMocks();
    config = new ConfigService({
      ai: {
        credentialEncryptionKey: 'x'.repeat(40),
        gemini: { apiKey: 'platform-only' },
      },
    });
    const prisma = {
      workspace: { findFirst, update },
      workspaceAiCredential: { deleteMany, updateMany },
    };
    const limiter = { schedule: <T>(fn: () => Promise<T>) => fn() };
    service = new WorkspaceAiKeysService(
      prisma as unknown as PrismaService,
      config,
      new AiProvidersService(config, limiter as AiProviderRateLimiterService),
    );
    findFirst.mockResolvedValue({ ownerId: 'owner', aiCredentials: [] });
    fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve(
        Response.json({
          usageMetadata: { totalTokenCount: 23 },
          candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }],
        }),
      ),
    );
  });
  afterEach(() => jest.restoreAllMocks());

  it('rejects short keys and header injection', () => {
    for (const value of ['short', apiKey + '\r\nInjected: value']) {
      expect(
        validateSync(
          Object.assign(new ConnectProviderDto(), { apiKey: value }),
        ),
      ).not.toHaveLength(0);
    }
  });

  it('blocks outsiders, and allows only the owner to verify, rotate or delete', async () => {
    findFirst.mockResolvedValueOnce(null);
    await expect(service.status('ws', 'outsider')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.connect('ws', 'member', apiKey)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.disconnect('ws', 'member')).rejects.toThrow(
      ForbiddenException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('rejects missing encryption configuration before making a request', async () => {
    config.set('ai.credentialEncryptionKey', '');
    await expect(service.connect('ws', 'owner', apiKey)).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses a bounded header-only probe, stores ciphertext, and isolates workspace keys', async () => {
    const status = await service.connect('ws', 'owner', apiKey);
    expect(status.canManage).toBe(true);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',
    );
    expect(options?.headers).toMatchObject({ 'x-goog-api-key': apiKey });
    expect(options?.redirect).toBe('error');
    expect(options?.body).not.toContain(apiKey);
    expect(options?.body).not.toContain(prompt.userPrompt);
    expect(options?.body).toContain('maxOutputTokens');
    expect(JSON.stringify(update.mock.calls)).not.toContain(apiKey);
    const credential = update.mock.calls[0][0].data.aiCredentials.upsert.create;
    findFirst.mockResolvedValue({
      ownerId: 'owner',
      aiCredentials: [credential],
    });
    const member = await service.status('ws', 'member');
    expect(member.canManage).toBe(false);
    expect(member.providers[0].connected).toBe(true);
    expect(JSON.stringify(member)).not.toContain(apiKey);
    await service.generate('ws', 'member', prompt);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        workspaceId: 'ws',
        provider: 'gemini',
        encryptedKey: credential.encryptedKey,
      },
      data: { tokens: { increment: 23 } },
    });
    expect(findFirst).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          id: 'ws',
          status: 'ACTIVE',
          deletedAt: null,
          members: { some: { userId: 'member' } },
        },
      }),
    );
    expect(fetchMock.mock.calls[1][1]?.headers).toMatchObject({
      'x-goog-api-key': apiKey,
    });
    // Even copying the database row cannot authorize its use in another workspace.
    await expect(service.generate('other', 'member', prompt)).rejects.toThrow(
      ServiceUnavailableException,
    );
    findFirst.mockResolvedValue({
      ownerId: 'successor',
      aiCredentials: [credential],
    });
    await expect(service.generate('ws', 'member', prompt)).rejects.toThrow(
      'disconnected',
    );
    findFirst.mockResolvedValue(null);
    await expect(service.generate('ws', 'outsider', prompt)).rejects.toThrow(
      ForbiddenException,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    'groq',
    'openai',
    'cloudflare',
    'huggingface',
    'openrouter',
    'ollama',
    'xai',
    'mistral',
    'deepseek',
    'anthropic',
  ] as const)(
    'routes %s verification only to the configured provider',
    async (provider) => {
      fetchMock.mockResolvedValueOnce(
        Response.json({
          message: { content: '{"ok":true}' },
          choices: [{ message: { content: '{"ok":true}' } }],
          content: [{ text: '{"ok":true}' }],
        }),
      );
      await service.connect(
        'ws',
        'owner',
        apiKey,
        provider,
        undefined,
        'a'.repeat(32),
      );
      const [url, options] = fetchMock.mock.calls[0];
      expect(url).toMatch(/^https:/);
      expect(url).not.toContain(apiKey);
      expect(options?.headers).toMatchObject(
        provider === 'anthropic'
          ? { 'x-api-key': apiKey }
          : { Authorization: 'Bearer ' + apiKey },
      );
      expect(JSON.stringify(update.mock.calls)).not.toContain(apiKey);
    },
  );
  it.each([400, 403, 429, 500])(
    'keeps the previous key and suppresses provider error bodies on HTTP %i',
    async (status) => {
      fetchMock.mockResolvedValueOnce(
        Response.json({ error: apiKey }, { status }),
      );
      await expect(service.connect('ws', 'owner', apiKey)).rejects.toThrow(
        /Gemini/,
      );
      expect(update).not.toHaveBeenCalled();
      expect(deleteMany).not.toHaveBeenCalled();
    },
  );

  it('discards low-level errors and empty responses without saving', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error(apiKey))
      .mockResolvedValueOnce(Response.json({}));
    for (let i = 0; i < 2; i++) {
      await expect(service.connect('ws', 'owner', apiKey)).rejects.toThrow(
        'Gemini did not return a usable response',
      );
    }
    expect(update).not.toHaveBeenCalled();
  });

  it('scopes disconnection and refuses to fall back to a configured platform key', async () => {
    expect(
      (await service.disconnect('ws', 'owner')).providers[0].connected,
    ).toBe(false);
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        workspaceId: 'ws',
        provider: 'gemini',
        ownerId: 'owner',
        workspace: { ownerId: 'owner' },
      },
    });
    await expect(service.generate('ws', 'member', prompt)).rejects.toThrow(
      'disconnected',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
