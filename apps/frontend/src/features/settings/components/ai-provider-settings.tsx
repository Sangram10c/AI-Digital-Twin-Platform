import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';

interface AiProviderSettingsProps {
  defaultProvider: string;
  onDefaultProviderChange: (provider: string) => void;
}

const SUPPORTED_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    desc: 'Google models using the platform API key',
    icon: '✨',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    desc: 'Ultra-low latency LPU inference engine',
    icon: '⚡',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    desc: 'Industry standard generative reasoning models',
    icon: '🧠',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    desc: 'Advanced technical reasoning & coding intelligence',
    icon: '🎭',
  },
  {
    id: 'ollama',
    name: 'Local Ollama',
    desc: 'Self-hosted airgapped private local models',
    icon: '🦙',
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare Workers AI',
    desc: 'Edge-distributed serverless inference',
    icon: '☁️',
  },
];

export function AiProviderSettings({
  defaultProvider,
  onDefaultProviderChange,
}: AiProviderSettingsProps) {
  const providerOptions = SUPPORTED_PROVIDERS.map((p) => ({
    value: p.id,
    label: p.name,
  }));

  return (
    <Card className="border border-slate-800 bg-[#0b101f] p-6 rounded-2xl shadow-xl space-y-6">
      <CardHeader className="p-0 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base font-bold text-white">Platform providers</CardTitle>
          <CardDescription className="text-xs text-slate-400">
            These providers use the platform configuration. Availability depends on server settings.
          </CardDescription>
        </div>
      </CardHeader>

      <div className="space-y-3 pt-2">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-300">Default Workspace Provider</label>
          <div className="max-w-xs">
            <Select
              value={defaultProvider}
              onChange={(e) => onDefaultProviderChange(e.target.value)}
              options={providerOptions}
              className="bg-slate-900 border-slate-800 text-xs"
            />
          </div>
          <p className="text-[11px] text-slate-400">
            The workspace key is only used when selected in AI Chat.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        {SUPPORTED_PROVIDERS.map((p) => {
          const isSelectedDefault = defaultProvider === p.id;
          return (
            <div
              key={p.id}
              className={`p-4 rounded-xl border transition-colors space-y-2.5 ${
                isSelectedDefault
                  ? 'border-blue-500/50 bg-blue-950/20 shadow-lg shadow-blue-500/5'
                  : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base">{p.icon}</span>
                  <span className="text-xs font-bold text-white">{p.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {isSelectedDefault && (
                    <Badge variant="ai" size="sm" className="font-mono text-[9px]">
                      Default
                    </Badge>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">{p.desc}</p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
