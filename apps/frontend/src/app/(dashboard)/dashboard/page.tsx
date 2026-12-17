'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/store/workspace.store';
export default function DashboardPage() {
  const router = useRouter();
  useEffect(() => {
    const slug = useWorkspaceStore.getState().currentWorkspace?.slug;
    router.replace(slug ? '/' + encodeURIComponent(slug) + '/dashboard' : '/workspaces');
  }, [router]);
  return <p role="status">Opening workspace...</p>;
}
