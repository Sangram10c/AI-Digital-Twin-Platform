'use client';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api.service';
import { Button } from '@/components/ui/button';
import { useWorkspaceKeys, type KeyStatus, type Connection } from '../use-workspace-keys';

export function WorkspaceKeys({ workspaceId }: { workspaceId: string }) {
  const { status, path, queryKey } = useWorkspaceKeys(workspaceId);
  const client = useQueryClient();
  const [active, setActive] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const info = status.data;
  function toggle(id: string) {
    setError('');
    setNotice('');
    setActive(id);
  }
  async function change(row: Connection, event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!info?.canManage || busy) return;
    const form = event?.currentTarget;
    const fields = form ? new FormData(form) : null;
    form?.reset();
    setBusy(true);
    setError('');
    try {
      const endpoint = path + '/' + row.id;
      const response = fields
        ? await api.put<KeyStatus>(endpoint, {
            apiKey: String(fields.get('key')).trim(),
            model: fields.get('model') || undefined,
            account: fields.get('account') || undefined,
          })
        : await api.delete<KeyStatus>(endpoint);
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, response.data);
      toggle('');
      setNotice(row.name + (fields ? ' connected. Select it in AI Chat.' : ' disconnected.'));
    } catch {
      setError(
        fields
          ? 'Verification failed. Check the key, model access and available quota.'
          : 'Could not confirm removal. Refresh and retry.',
      );
      void status.refetch();
    } finally {
      setBusy(false);
    }
  }
  if (!info)
    return (
      <p role="status">
        {status.isError ? (
          <button onClick={() => void status.refetch()}>Could not load providers. Retry</button>
        ) : (
          'Loading AI providers...'
        )}
      </p>
    );
  const connected = info.providers.filter((p) => p.connected).length;
  const input =
    'mt-1 block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground';
  return (
    <section className="rounded-2xl border border-border bg-card text-card-foreground shadow-sm">
      <header className="space-y-2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Workspace API keys</h2>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            {connected} of {info.providers.length} connected
          </span>
        </div>
        <p className="text-sm text-muted-foreground">
          Members can select connected models in AI Chat. Usage counts tokens reported for
          successful workspace chats since connection or replacement. Provider balances and usage
          outside this workspace are excluded.
        </p>
        <p className="text-xs text-muted-foreground">
          For other models, connect OpenRouter and enter the model ID from its catalog. Use an
          OpenRouter key for that connection.
        </p>
        {!info.canManage && <p>Only the workspace owner can manage keys.</p>}
        {notice && (
          <p role="status" className="text-sm font-medium">
            {notice}
          </p>
        )}
      </header>
      {[...info.providers]
        .sort((a, b) => Number(b.connected) - Number(a.connected))
        .map((row) => (
          <div key={row.id} className="border-t border-border px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 basis-44">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{row.name}</h3>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span
                      className={
                        row.connected
                          ? 'size-2 rounded-full bg-emerald-500'
                          : 'size-2 rounded-full bg-muted-foreground/50'
                      }
                    />
                    {row.connected ? 'Connected' : 'Not connected'}
                  </span>
                </div>
                <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                  {row.model}
                  {row.connected ? '  ****' + (row.suffix ?? '') : ''}
                </p>
              </div>
              {row.connected && (
                <div className="text-xs">
                  <strong className="tabular-nums">{Number(row.tokens).toLocaleString()}</strong>{' '}
                  tokens used{row.unmetered > 0 && <p>+ {row.unmetered} chats without counts</p>}
                </div>
              )}
              {info.canManage && (
                <div className="flex items-center gap-3">
                  {row.connected && (
                    <button
                      className="text-xs font-medium text-primary"
                      disabled={busy}
                      onClick={() => toggle(row.id)}
                    >
                      Replace key
                    </button>
                  )}
                  <Button
                    size="sm"
                    variant={row.connected ? 'secondary' : 'ai'}
                    disabled={busy}
                    aria-label={(row.connected ? 'Disconnect ' : 'Connect ') + row.name}
                    onClick={() => toggle(row.connected ? 'remove-' + row.id : row.id)}
                  >
                    {row.connected ? 'Disconnect' : 'Connect'}
                  </Button>
                </div>
              )}
            </div>
            {info.canManage && active === row.id && (
              <form
                className="mt-4 space-y-3 rounded-xl border border-border bg-muted/30 p-4 text-sm"
                onSubmit={(event) => void change(row, event)}
              >
                <div className="flex flex-wrap gap-4 text-primary underline">
                  <a href={row.link} target="_blank" rel="noopener noreferrer">
                    Get a {row.name} API key &#8599;
                  </a>
                  {row.id === 'gemini' && (
                    <a
                      href="https://aistudio.google.com/projects"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Set up paid API access &#8599;
                    </a>
                  )}
                </div>
                <label className="block">
                  {row.name} API key
                  <input
                    id={row.id + '-key'}
                    name="key"
                    required
                    minLength={16}
                    maxLength={512}
                    type="password"
                    autoComplete="new-password"
                    className={input}
                  />
                </label>
                {row.id === 'cloudflare' && (
                  <label className="block">
                    Cloudflare account ID
                    <input name="account" required pattern="[a-fA-F0-9]{32}" className={input} />
                  </label>
                )}
                {row.id !== 'gemini' && (
                  <label className="block">
                    Model ID
                    <input
                      name="model"
                      required
                      maxLength={128}
                      defaultValue={row.model}
                      className={input}
                    />
                  </label>
                )}
                <p className="text-xs text-muted-foreground">
                  Verification makes one small API call. Members can send prompts and repository
                  context to this provider and use your quota. Charges may apply. Replacing a key
                  resets its usage counter.
                </p>
                <div className="flex gap-3">
                  <Button disabled={busy} type="submit" size="sm">
                    {busy
                      ? 'Verifying...'
                      : row.connected
                        ? 'Verify & replace'
                        : 'Verify & connect'}
                  </Button>
                  <button disabled={busy} type="button" onClick={() => toggle('')}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
            {active === 'remove-' + row.id && (
              <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
                Disconnect {row.name} for everyone and clear its usage counter?
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy}
                  onClick={() => void change(row)}
                >
                  Remove key
                </Button>
                <button disabled={busy} onClick={() => toggle('')}>
                  Cancel
                </button>
              </div>
            )}
            {error && active.endsWith(row.id) && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        ))}
    </section>
  );
}
