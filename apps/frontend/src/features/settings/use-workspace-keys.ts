import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api.service';
import { useAuthStore } from '@/store/auth.store';

export interface Connection {
  id: string;
  name: string;
  model: string;
  connected: boolean;
  link: string;
  suffix: string | null;
  tokens: string;
  unmetered: number;
}
export interface KeyStatus {
  canManage: boolean;
  providers: Connection[];
}
export function useWorkspaceKeys(workspaceId: string) {
  const userId = useAuthStore((state) => state.user?.id);
  const path = '/workspaces/' + encodeURIComponent(workspaceId) + '/ai-keys';
  const queryKey = ['workspace-ai-keys', workspaceId, userId];
  const status = useQuery({
    queryKey,
    queryFn: async ({ signal }) => (await api.get<KeyStatus>(path, { signal })).data,
    enabled: Boolean(userId && workspaceId && workspaceId !== 'default'),
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });
  return { status, path, queryKey };
}
