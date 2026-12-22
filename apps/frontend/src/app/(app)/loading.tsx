import { LoadingSpinner } from '@/components/shared/loading-spinner';

export default function WorkspaceLoading() {
  return (
    <div role="status" className="py-12">
      <LoadingSpinner />
      <span className="sr-only">Loading workspace page</span>
    </div>
  );
}
