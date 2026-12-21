'use client';

import Link from 'next/link';
import * as React from 'react';
import { Button } from '@/components/ui/button';

interface ChatHeaderProps {
  title?: string | null;
  repositoryHref?: string;
  repositoryName?: string | null;
  isPinned?: boolean;
  onNewChat: () => void;
  onToggleSidebar?: () => void;
  onRename?: (newTitle: string) => void;
  onTogglePin?: () => void;
}

export function ChatHeader({
  title = 'AI Conversation',
  repositoryName,
  repositoryHref,
  isPinned = false,
  onNewChat,
  onToggleSidebar,
  onRename,
  onTogglePin,
}: ChatHeaderProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const [customTitle, setCustomTitle] = React.useState<string | null>(null);

  const displayTitle = customTitle ?? title ?? 'New Conversation';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (displayTitle.trim() && displayTitle !== title) {
      onRename?.(displayTitle.trim());
    }
    setIsEditing(false);
  };

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-border/70 px-3 py-3 sm:px-6">
      <div className="flex items-center gap-3 min-w-0 sm:gap-5">
        <button
          type="button"
          aria-label="Chat history"
          title="Chat history"
          onClick={onToggleSidebar}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-border bg-card px-2.5 py-2 text-sm font-medium text-foreground hover:bg-muted"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2" />
          </svg>
          <span className="hidden sm:inline">History</span>
        </button>
        <div className="flex min-w-0 flex-col-reverse items-start gap-1">
          <div
            className="flex max-w-full items-center gap-1.5 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
            title={repositoryName || 'All repositories'}
          >
            <svg
              className="shrink-0"
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            >
              <path d="M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12v-4M9 6v7" />
            </svg>
            <span className="hidden md:inline">Repository</span>
            {repositoryHref ? (
              <Link className="truncate hover:underline" href={repositoryHref}>
                {repositoryName}
              </Link>
            ) : (
              <span className="truncate">{repositoryName || 'All repositories'}</span>
            )}
          </div>
          {isEditing ? (
            <form onSubmit={handleSave} className="flex items-center gap-1.5 mt-0.5">
              <input
                type="text"
                value={displayTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                aria-label="Rename conversation"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setCustomTitle(null);
                    setIsEditing(false);
                  }
                }}
                onBlur={() => {
                  setCustomTitle(null);
                  setIsEditing(false);
                }}
                autoFocus
                className="w-full min-w-0 bg-slate-900 border border-blue-500 rounded px-1.5 py-0.5 text-xs text-white outline-none"
              />
            </form>
          ) : (
            <h1 className="max-w-full min-w-0 text-foreground">
              {onTogglePin ? (
                <button
                  type="button"
                  aria-label={'Rename conversation: ' + displayTitle}
                  title={displayTitle + ' - Click to rename'}
                  onClick={() => {
                    setCustomTitle(displayTitle);
                    setIsEditing(true);
                  }}
                  className="block max-w-full truncate text-left text-sm sm:text-base font-semibold hover:text-primary"
                >
                  {displayTitle}
                </button>
              ) : (
                displayTitle
              )}
            </h1>
          )}
        </div>
      </div>

      {/* Header Actions */}
      <div className="flex shrink-0 items-center gap-2">
        {onTogglePin && (
          <Button
            type="button"
            variant="ghost"
            aria-label={isPinned ? 'Unpin conversation' : 'Pin conversation'}
            aria-pressed={isPinned}
            size="sm"
            onClick={onTogglePin}
            className={`h-7 px-2 text-xs flex items-center gap-1.5 ${
              isPinned
                ? 'text-blue-400 border-blue-500/30 hover:bg-blue-950/40'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill={isPinned ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="17" x2="12" y2="22" />
              <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v7.55l-1.78.9A2 2 0 0 0 5 15.24Z" />
            </svg>
            <span className="hidden sm:inline">{isPinned ? 'Pinned' : 'Pin'}</span>
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="ai"
          aria-label="New chat"
          onClick={onNewChat}
          className="h-9 gap-1.5 px-2.5 sm:px-4"
        >
          <span className="text-lg">+</span>
          <span className="hidden sm:inline">New chat</span>
        </Button>
      </div>
    </header>
  );
}
