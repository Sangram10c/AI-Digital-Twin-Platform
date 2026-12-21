'use client';

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import type { AIProvider } from '@/types/chat.types';

interface ModelSelectorProps {
  selectedProvider: AIProvider;
  onSelectProvider: (provider: AIProvider) => void;
  workspaceProviders?: { id: string; name: string }[];
  disabled?: boolean;
}

const PROVIDERS: Array<{
  id: AIProvider;
  name: string;
  badge: string;
}> = [
  { id: 'gemini', name: 'Google Gemini', badge: 'Platform' },
  { id: 'groq', name: 'Groq (Llama 3.3)', badge: 'Low Latency' },
  { id: 'openai', name: 'OpenAI (GPT-4o)', badge: 'Reasoning' },
  { id: 'anthropic', name: 'Claude 3.5 Sonnet', badge: 'Analysis' },
  { id: 'ollama', name: 'Local Ollama', badge: 'Private' },
  { id: 'cloudflare', name: 'Cloudflare AI', badge: 'Edge' },
  { id: 'openrouter', name: 'OpenRouter', badge: 'Multi-model' },
  { id: 'huggingface', name: 'Hugging Face', badge: 'Open' },
];

export function ModelSelector({
  selectedProvider,
  onSelectProvider,
  workspaceProviders = [],
  disabled = false,
}: ModelSelectorProps) {
  const choices = [
    ...workspaceProviders.map((p) => ({
      id: ('workspace-' + p.id) as AIProvider,
      name: p.name + ' (workspace)',
      badge: 'Shared key',
    })),
    ...PROVIDERS,
  ];
  const current = choices.find((p) => p.id === selectedProvider) ?? {
    name: 'Unavailable provider',
  };

  return (
    <div className="relative inline-flex items-center">
      <DropdownMenu>
        <DropdownMenuTrigger className={disabled ? 'pointer-events-none opacity-50' : ''}>
          <button
            type="button"
            aria-label={'Select provider, ' + current.name}
            disabled={disabled}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800/80 hover:text-white cursor-pointer select-none"
          >
            <span className="font-medium text-slate-200">{current.name}</span>
            <svg
              className="h-3 w-3 text-slate-400"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="m18 15-6-6-6 6" />
            </svg>
          </button>
        </DropdownMenuTrigger>

        {/* Opens upward so it is never clipped off the bottom */}
        <DropdownMenuContent
          align="left"
          side="top"
          className="w-60 max-h-[55vh] overflow-y-auto bg-[#0b101f] border border-slate-800 shadow-2xl z-50 mb-2"
        >
          <DropdownMenuLabel>Select Model Provider</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {choices.map((provider) => (
            <DropdownMenuItem
              key={provider.id}
              onClick={() => onSelectProvider(provider.id)}
              className={
                provider.id === selectedProvider
                  ? 'bg-blue-950/60 text-blue-400 font-semibold border border-blue-500/20'
                  : ''
              }
            >
              <button
                type="button"
                disabled={disabled}
                className="flex items-center justify-between w-full"
              >
                <span className="text-xs">{provider.name}</span>
                <Badge variant="secondary" size="sm" className="text-[9px] font-mono">
                  {provider.badge}
                </Badge>
              </button>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
