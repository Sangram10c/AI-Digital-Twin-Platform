'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useWorkspaceKeys } from '@/features/settings/use-workspace-keys';
import { useAuthStore } from '@/store/auth.store';
import { chatService } from '@/services/chat.service';
import { githubService } from '@/services/github.service';
import { repositoryService } from '@/services/repository.service';
import type { Repository } from '@/services/repository.service';
import { useChatStream } from '../hooks/use-chat-stream';
import { ConversationSidebar } from './conversation-sidebar';
import { ChatHeader } from './chat-header';
import { MessageList } from './message-list';
import { MessageComposer } from './message-composer';
import { CitationDrawer } from './citation-drawer';
import { FilePreviewModal } from './file-preview-modal';
import { NewChatModal } from './new-chat-modal';
import type { AIProvider, Citation } from '@/types/chat.types';

interface ChatShellProps {
  workspaceId: string;
  workspaceSlug: string;
  initialConversationId?: string;
  /** Repository ID passed via ?repositoryId= query param from the dashboard Chat button */
  initialRepositoryId?: string;
}

export function ChatShell({
  workspaceId,
  workspaceSlug,
  initialConversationId,
  initialRepositoryId,
}: ChatShellProps) {
  const router = useRouter();
  const { user } = useAuthStore();

  const { status: keyStatus } = useWorkspaceKeys(workspaceId);
  const [choice, setChoice] = React.useState<{
    workspaceId: string;
    conversationId?: string;
    provider: AIProvider;
  } | null>(null);
  const customProvider =
    choice?.workspaceId === workspaceId && choice.conversationId === initialConversationId
      ? choice.provider
      : null;
  const history = React.useRef<HTMLDialogElement>(null);
  const client = useQueryClient();
  const refreshConversation = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['conversation', initialConversationId] }),
      client.invalidateQueries({ queryKey: ['conversations', workspaceId] }),
    ]);
  };
  const [isNewChatModalOpen, setIsNewChatModalOpen] = React.useState(false);
  const [selectedCitation, setSelectedCitation] = React.useState<Citation | null>(null);
  const [selectedFilePreview, setSelectedFilePreview] = React.useState<{
    filePath: string;
    citation?: Citation | null;
  } | null>(null);

  const activeConversationId = initialConversationId;

  // ── Auto-select the repository when navigating from the dashboard Chat button ──
  // Fetch all repos for the workspace and find the one matching initialRepositoryId.
  const { data: allRepos } = useQuery({
    queryKey: ['repositories', workspaceId],
    queryFn: () => repositoryService.getRepositories(workspaceId),
    enabled: Boolean(workspaceId && workspaceId !== 'default'),
  });

  // Fetch full conversation history from backend
  const { data: conversationData } = useQuery({
    queryKey: ['conversation', activeConversationId],
    queryFn: async () => {
      if (!activeConversationId) return null;
      return chatService.getConversation(activeConversationId);
    },
    enabled: Boolean(activeConversationId),
  });

  const targetRepoId = conversationData?.repositoryId || initialRepositoryId || undefined;
  const selectedRepo = allRepos?.find((repo) => repo.id === targetRepoId);

  // Query connected GitHub accounts for current workspace to fetch GitHub avatar
  const { data: githubAccounts } = useQuery({
    queryKey: ['github', 'accounts', workspaceId],
    queryFn: () => githubService.listWorkspaceAccounts(workspaceId),
    enabled: Boolean(workspaceId && workspaceId !== 'default'),
  });

  const githubAvatar =
    githubAccounts?.find((a) => a.status === 'ACTIVE')?.providerMetadata?.avatarUrl ||
    (githubAccounts?.[0]?.providerUsername
      ? `https://github.com/${githubAccounts[0].providerUsername}.png`
      : null);

  const userAvatar = user?.avatar || githubAvatar || null;
  const userName = user?.displayName || user?.firstName || 'Developer';
  const userFallback =
    user?.displayName?.slice(0, 2).toUpperCase() ||
    user?.firstName?.slice(0, 2).toUpperCase() ||
    (user?.email ? user.email.slice(0, 2).toUpperCase() : 'ME');

  const initialMessages = React.useMemo(() => {
    if (!conversationData?.messages) return [];
    return conversationData.messages.map((m) => ({
      id: m.id,
      role: (m.role?.toLowerCase() === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: m.content,
      sequenceNumber: m.sequenceNumber,
      tokenCount: m.tokenCount,
      createdAt:
        typeof m.createdAt === 'string' ? m.createdAt : new Date(m.createdAt).toISOString(),
    }));
  }, [conversationData]);

  // Derive active provider without cascading effect setState
  const selectedProvider: AIProvider =
    customProvider || (conversationData?.aiProvider?.toLowerCase() as AIProvider) || 'gemini';

  const { messages, isStreaming, sendMessage, editMessage, stopGeneration } = useChatStream({
    workspaceId,
    conversationId: activeConversationId,
    repositoryId: targetRepoId,
    provider: selectedProvider,
    initialMessages,
    onConversationCreated: (newId) => {
      const repoParam = targetRepoId ? `?repositoryId=${encodeURIComponent(targetRepoId)}` : '';
      router.replace(`/${workspaceSlug}/chat/${newId}${repoParam}`);
    },
  });

  const handleStartNewChat = (repo: Repository | null) => {
    const scope = repo ? '?repositoryId=' + encodeURIComponent(repo.id) : '';
    setIsNewChatModalOpen(false);
    router.push(`/${workspaceSlug}/chat` + scope);
  };

  const handleFileClick = (filePath: string) => {
    // Check if there is a matching citation for this file path in the current messages
    const allCitations: Citation[] = messages.flatMap((m) => m.citations || []);
    const matchingCitation = allCitations.find(
      (c) =>
        c.filePath === filePath ||
        c.filePath?.endsWith(filePath) ||
        filePath.endsWith(c.filePath || ''),
    );

    setSelectedFilePreview({
      filePath,
      citation: matchingCitation || null,
    });
  };

  // Badge & scope: use conversation's repo name → currently selected repo name → null (shows 'All Repositories')
  const currentRepoName =
    conversationData?.repositoryName || selectedRepo?.fullName || selectedRepo?.name || null;

  const currentTitle = conversationData?.title || 'New chat';

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      <dialog
        ref={history}
        aria-label="Chat history"
        onClick={(event) => {
          if (event.target === event.currentTarget) history.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-80 max-w-[90vw] bg-card text-card-foreground shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 pt-4">
            <h2 className="font-semibold">Chat history</h2>
            <button
              type="button"
              aria-label="Close history"
              className="grid size-8 place-items-center rounded-lg text-xl hover:bg-muted"
              onClick={() => history.current?.close()}
            >
              &times;
            </button>
          </div>
          <ConversationSidebar
            workspaceId={workspaceId}
            activeConversationId={activeConversationId}
            onSelectConversation={(id) => {
              history.current?.close();
              router.push('/' + workspaceSlug + '/chat/' + id);
            }}
            onNewChat={() => {
              history.current?.close();
              setIsNewChatModalOpen(true);
            }}
            className="h-auto min-h-0 w-full flex-1 border-0 bg-card sm:w-full"
          />
        </div>
      </dialog>
      <main className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <ChatHeader
          key={activeConversationId}
          onNewChat={() => setIsNewChatModalOpen(true)}
          title={currentTitle}
          repositoryName={
            currentRepoName ||
            (targetRepoId
              ? 'Repository details unavailable'
              : activeConversationId && !conversationData
                ? 'Loading repository...'
                : null)
          }
          repositoryHref={
            targetRepoId && currentRepoName
              ? '/' + workspaceSlug + '/repositories/' + targetRepoId
              : undefined
          }
          isPinned={conversationData?.isPinned}
          onToggleSidebar={() => history.current?.showModal()}
          onRename={async (newTitle) => {
            if (activeConversationId) {
              await chatService.updateTitle(activeConversationId, newTitle);
              await refreshConversation();
            }
          }}
          onTogglePin={
            activeConversationId
              ? async () => {
                  if (activeConversationId) {
                    if (conversationData?.isPinned) {
                      await chatService.unpinConversation(activeConversationId);
                    } else {
                      await chatService.pinConversation(activeConversationId);
                    }
                    await refreshConversation();
                  }
                }
              : undefined
          }
        />

        {/* Message Stream List */}
        <MessageList
          messages={messages}
          repositoryName={currentRepoName}
          onSelectPrompt={(prompt) => sendMessage(prompt, selectedProvider)}
          onCitationClick={(citation) => setSelectedCitation(citation)}
          onFileClick={handleFileClick}
          onEditPrompt={(msgId, newPrompt) => editMessage(msgId, newPrompt, selectedProvider)}
          userAvatar={userAvatar}
          userName={userName}
          userFallback={userFallback}
        />

        {/* Message Composer */}
        <MessageComposer
          onSend={(text, prov) => sendMessage(text, prov)}
          onStop={stopGeneration}
          isStreaming={isStreaming}
          selectedProvider={selectedProvider}
          workspaceProviders={keyStatus.data?.providers?.filter((p) => p.connected) ?? []}
          onSelectProvider={(provider) =>
            setChoice({ workspaceId, conversationId: initialConversationId, provider })
          }
        />
      </main>

      {/* New Chat Modal */}
      <NewChatModal
        open={isNewChatModalOpen}
        onOpenChange={setIsNewChatModalOpen}
        workspaceId={workspaceId}
        onStartChat={handleStartNewChat}
      />

      {/* Citation Details Drawer */}
      <CitationDrawer
        citation={selectedCitation}
        open={Boolean(selectedCitation)}
        onOpenChange={(open) => {
          if (!open) setSelectedCitation(null);
        }}
      />

      {/* File Code Preview Popup Modal */}
      <FilePreviewModal
        open={Boolean(selectedFilePreview)}
        onOpenChange={(open) => {
          if (!open) setSelectedFilePreview(null);
        }}
        filePath={selectedFilePreview?.filePath || null}
        citation={selectedFilePreview?.citation}
        allCitations={messages.flatMap((m) => m.citations || [])}
        repositoryName={currentRepoName}
        workspaceId={workspaceId}
      />
    </div>
  );
}
