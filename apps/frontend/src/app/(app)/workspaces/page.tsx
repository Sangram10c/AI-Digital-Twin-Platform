'use client';

import { workspaceLabel, isGeneratedWorkspaceSlug } from '@/utils/workspace-label';
import * as React from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth.store';
import { hasPermission } from '@/lib/permissions';
import { useRouter } from 'next/navigation';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { useWorkspaceStore } from '@/store/workspace.store';
import { repositoryService } from '@/services/repository.service';
import { workspaceService } from '@/services/workspace.service';

export default function WorkspacesPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { workspaces, setWorkspaces, setCurrentWorkspace } = useWorkspaceStore();
  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = React.useState('');
  const [newWorkspaceDesc, setNewWorkspaceDesc] = React.useState('');
  const [needsLoad] = React.useState(() => {
    const { loadedAt } = useWorkspaceStore.getState();
    return !loadedAt || Date.now() - loadedAt >= 15000;
  });
  const [isLoading, setIsLoading] = React.useState(needsLoad);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const [isCreating, setIsCreating] = React.useState(false);
  const [connectionError, setConnectionError] = React.useState<string | null>(null);
  const [createError, setCreateError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!needsLoad) return;
    async function loadWorkspaces() {
      try {
        const list = await workspaceService.getWorkspaces();
        setWorkspaces(list);
      } catch {
        setLoadFailed(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadWorkspaces();
  }, [needsLoad, setWorkspaces]);

  const handleSelectWorkspace = (slug: string) => {
    const ws = workspaces.find((w) => w.slug === slug);
    if (ws) setCurrentWorkspace(ws);
    router.push(`/${slug}/dashboard`);
  };

  const connectFirstWorkspace = async () => {
    if (isCreating || workspaces.length) return;
    setIsCreating(true);
    setConnectionError(null);
    try {
      const workspace = await workspaceService.createWorkspace({
        name: 'My Workspace ' + crypto.randomUUID().slice(0, 8),
      });
      setWorkspaces([workspace]);
      setCurrentWorkspace(workspace);
      try {
        const url = await repositoryService.getConnectGithubUrl(workspace.id);
        if (url) {
          window.location.assign(url);
          return;
        }
      } catch {
        // Keep the workspace and allow retry without creating another one.
      }
      router.push('/' + workspace.slug + '/settings/integrations');
    } catch {
      setConnectionError('Could not create your workspace. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    setIsCreating(true);
    setCreateError(null);

    try {
      const created = await workspaceService.createWorkspace({
        name: newWorkspaceName.trim(),
        description: newWorkspaceDesc.trim() || undefined,
      });

      if (created) {
        setWorkspaces([...workspaces, created]);
        setCurrentWorkspace(created);
        setCreateModalOpen(false);
        router.push(`/${created.slug}/dashboard`);
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string | string[] } } };
      const msg = apiErr.response?.data?.message || 'Failed to create workspace. Please try again.';
      setCreateError(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight sm:text-3xl">
            Your Workspaces
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">Choose a workspace to continue.</p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)} size="sm" variant="ai" className="text-xs">
          <svg
            className="mr-1.5 h-3.5 w-3.5"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" x2="12" y1="5" y2="19" />
            <line x1="5" x2="19" y1="12" y2="12" />
          </svg>
          New Workspace
        </Button>
      </div>

      {isLoading && workspaces.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 space-y-3">
          <LoadingSpinner size="lg" />
          <span className="text-xs text-slate-400 font-mono">Loading workspaces...</span>
        </div>
      ) : loadFailed && !workspaces.length ? (
        <div role="alert" className="text-center space-y-4">
          <p>Unable to load your workspaces.</p>
          <Button onClick={() => window.location.reload()}>Try again</Button>
        </div>
      ) : workspaces.length === 0 ? (
        <Card className="border border-slate-800 bg-[#0b101f] p-12 text-center space-y-4 rounded-2xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 border border-slate-800 text-slate-400 text-2xl">
            🏢
          </div>
          <div className="space-y-1">
            <CardTitle className="text-base font-bold">Connect your first repository</CardTitle>
            <CardDescription className="text-sm max-w-md mx-auto">
              Connect GitHub to create a private workspace and choose which repositories to sync.
              You can rename your workspace later.
            </CardDescription>
          </div>
          {connectionError && (
            <p role="alert" className="text-sm text-red-500">
              {connectionError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button onClick={connectFirstWorkspace} isLoading={isCreating} variant="ai">
              Connect GitHub
            </Button>
            <Button
              disabled={isCreating}
              onClick={() => setCreateModalOpen(true)}
              variant="outline"
            >
              Create workspace manually
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {workspaces.map((ws) => (
            <Card
              key={ws.id || ws.slug}
              interactive
              onClick={() => handleSelectWorkspace(ws.slug)}
              className="p-6 flex flex-col justify-between space-y-4 bg-[#0b101f] border-slate-800/80 rounded-2xl hover:border-blue-500/50 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Avatar
                    fallback={workspaceLabel(ws.name)}
                    size="md"
                    className="bg-blue-950/60 text-blue-400 border border-blue-500/20 font-bold"
                  />
                  <Badge variant="secondary" size="sm" className="font-mono text-[10px]">
                    {ws.role || 'Role unavailable'}
                  </Badge>
                </div>
                <div>
                  <CardTitle className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                    {workspaceLabel(ws.name)}
                  </CardTitle>
                  {!isGeneratedWorkspaceSlug(ws.slug) && (
                    <CardDescription className="mt-1 font-mono text-[11px] text-slate-400">
                      /{ws.slug}
                    </CardDescription>
                  )}
                </div>
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {ws.description || 'Enterprise repository and AI conversation workspace.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <Link
                  href={'/' + ws.slug + '/dashboard'}
                  onClick={(event) => {
                    event.stopPropagation();
                    setCurrentWorkspace(ws);
                  }}
                  className="font-medium text-foreground hover:text-primary"
                >
                  Enter Workspace{' '}
                  <span aria-hidden="true" className="text-primary">
                    &#8594;
                  </span>
                </Link>
                {hasPermission('workspace.manage', user, ws) && (
                  <Link
                    href={'/' + ws.slug + '/settings'}
                    aria-label={'Settings for ' + workspaceLabel(ws.name)}
                    onClick={(event) => {
                      event.stopPropagation();
                      setCurrentWorkspace(ws);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 font-medium text-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-primary"
                  >
                    <svg
                      aria-hidden="true"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <path d="M4 7h5m4 0h7M4 17h10m4 0h2" />
                      <circle cx="11" cy="7" r="2" />
                      <circle cx="16" cy="17" r="2" />
                    </svg>
                    Settings
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Workspace Modal */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="max-w-md bg-[#0b101f] border-slate-800 text-white">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-white">
                Create New Workspace
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-400">
                Workspaces isolate repositories, embeddings, and chat conversations.
              </DialogDescription>
            </DialogHeader>

            {createError && (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-300">
                {createError}
              </div>
            )}

            <div className="space-y-3.5 my-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Workspace Name</label>
                <Input
                  placeholder="e.g. Acme Mobile Engineering"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  autoFocus
                  required
                  className="bg-slate-900/60 border-slate-800 focus:border-blue-500 text-white text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Description (Optional)
                </label>
                <Input
                  placeholder="e.g. Core microservices and cloud infrastructure"
                  value={newWorkspaceDesc}
                  onChange={(e) => setNewWorkspaceDesc(e.target.value)}
                  className="bg-slate-900/60 border-slate-800 focus:border-blue-500 text-white text-xs"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="ai"
                size="sm"
                isLoading={isCreating}
                className="text-xs"
              >
                Create Workspace
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
