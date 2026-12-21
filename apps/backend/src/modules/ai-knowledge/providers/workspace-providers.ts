import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type {
  AiProviderRequest,
  SupportedAiProvider,
} from '../interfaces/ai-knowledge.interfaces';
import { parseProviderJsonContent } from './ai-provider-response.parser';

export const catalog = {
  gemini: [
    'Google Gemini',
    'gemini-3.1-flash-lite',
    'https://aistudio.google.com/apikey',
    '',
  ],
  openai: [
    'OpenAI',
    'gpt-4o-mini',
    'https://platform.openai.com/api-keys',
    'https://api.openai.com/v1/chat/completions',
  ],
  anthropic: [
    'Anthropic Claude',
    'claude-sonnet-4-6',
    'https://platform.claude.com/settings/keys',
    'https://api.anthropic.com/v1/messages',
  ],
  groq: [
    'Groq',
    'llama-3.1-8b-instant',
    'https://console.groq.com/keys',
    'https://api.groq.com/openai/v1/chat/completions',
  ],
  openrouter: [
    'OpenRouter',
    'openrouter/free',
    'https://openrouter.ai/settings/keys',
    'https://openrouter.ai/api/v1/chat/completions',
  ],
  huggingface: [
    'Hugging Face',
    'Qwen/Qwen2.5-7B-Instruct',
    'https://huggingface.co/settings/tokens',
    'https://router.huggingface.co/v1/chat/completions',
  ],
  cloudflare: [
    'Cloudflare Workers AI',
    '@cf/meta/llama-3.1-8b-instruct',
    'https://dash.cloudflare.com/profile/api-tokens',
    'https://api.cloudflare.com/client/v4/accounts/',
  ],
  xai: [
    'xAI Grok',
    'grok-4.7',
    'https://console.x.ai/',
    'https://api.x.ai/v1/chat/completions',
  ],
  deepseek: [
    'DeepSeek',
    'deepseek-flash',
    'https://platform.deepseek.com/api_keys',
    'https://api.deepseek.com/chat/completions',
  ],
  mistral: [
    'Mistral AI',
    'mistral-small-latest',
    'https://console.mistral.ai/api-keys',
    'https://api.mistral.ai/v1/chat/completions',
  ],
  ollama: [
    'Ollama Cloud',
    'gpt-oss:120b',
    'https://ollama.com/settings/keys',
    'https://ollama.com/api/chat',
  ],
} satisfies Record<SupportedAiProvider, string[]>;
export type Provider = keyof typeof catalog;
export function providerId(id: string): Provider {
  if (!Object.hasOwn(catalog, id))
    throw new BadRequestException('Unsupported provider');
  return id as Provider;
}

interface Completion {
  message?: { content?: string };
  prompt_eval_count?: number;
  eval_count?: number;
  choices?: { message?: { content?: string } }[];
  content?: { text?: string }[];
  usage?: {
    total_tokens?: number;
    input_tokens?: number;
    output_tokens?: number;
    cache_read_input_tokens?: number;
    cache_creation_input_tokens?: number;
  };
}
export async function complete(
  provider: Provider,
  model: string,
  key: string,
  account: string | undefined,
  prompt: AiProviderRequest,
  verify: boolean,
) {
  const started = Date.now();
  const claude = provider === 'anthropic';
  let url = catalog[provider][3];
  if (provider === 'cloudflare') {
    if (!account || !/^[a-f0-9]{32}$/i.test(account))
      throw new BadRequestException('A Cloudflare account ID is required');
    url += account + '/ai/v1/chat/completions';
  }
  const auth: Record<string, string> = claude
    ? { 'x-api-key': key, 'anthropic-version': '2023-06-01' }
    : { Authorization: 'Bearer ' + key };
  const user = { role: 'user', content: prompt.userPrompt };
  const body =
    provider === 'ollama'
      ? {
          model,
          stream: false,
          messages: [{ role: 'system', content: prompt.systemPrompt }, user],
          ...(verify ? { options: { num_predict: 256 } } : {}),
        }
      : claude
        ? {
            model,
            system: prompt.systemPrompt,
            messages: [user],
            max_tokens: verify ? 64 : 4096,
          }
        : {
            model,
            messages: [{ role: 'system', content: prompt.systemPrompt }, user],
            ...(verify
              ? provider === 'openai'
                ? { max_completion_tokens: 128 }
                : { max_tokens: 128 }
              : {}),
          };
  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(verify ? 12000 : 60000),
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      if ([400, 401, 403, 404, 422].includes(response.status))
        throw new BadRequestException('Check the API key and model access.');
      throw new Error();
    }
    const data = (await response.json()) as Completion;
    const rawText = (
      claude
        ? data.content?.find((p) => p.text)?.text
        : provider === 'ollama'
          ? data.message?.content
          : data.choices?.[0]?.message?.content
    )?.trim();
    if (!rawText || rawText.includes(key)) throw new Error();
    const u = data.usage;
    const tokens =
      (data.prompt_eval_count !== undefined && data.eval_count !== undefined
        ? data.prompt_eval_count + data.eval_count
        : undefined) ??
      u?.total_tokens ??
      (u?.input_tokens !== undefined && u.output_tokens !== undefined
        ? u.input_tokens +
          u.output_tokens +
          (u.cache_read_input_tokens ?? 0) +
          (u.cache_creation_input_tokens ?? 0)
        : undefined);
    return {
      provider,
      model,
      rawText,
      output: parseProviderJsonContent(rawText),
      latencyMs: Date.now() - started,
      tokens,
    };
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new ServiceUnavailableException(
      'Provider unavailable. Check quota and model access.',
    );
  }
}
