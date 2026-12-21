import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WorkspaceKeys } from './workspace-keys';
import { ModelSelector } from '@/features/chat/components/model-selector';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn(), delete: vi.fn() }));
vi.mock('@/services/api.service', () => ({ api }));
vi.mock('@/store/auth.store', () => ({ useAuthStore: () => 'test-user' }));

const info = { canManage: true, connected: false, model: 'gemini-3.1-flash-lite' };
const path = '/workspaces/test-ws/ai-keys/gemini';
function payload(status: typeof info) {
  return {
    canManage: status.canManage,
    providers: [
      {
        ...status,
        id: 'gemini',
        name: 'Gemini',
        tokens: '123',
        suffix: status.connected ? '1234' : null,
      },
    ],
  };
}
function mount(status = info) {
  api.get.mockResolvedValue({ data: payload(status) });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <WorkspaceKeys workspaceId="test-ws" />
    </QueryClientProvider>,
  );
  return client;
}
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Gemini connection', () => {
  it('verifies once, clears the field and confirms removal without caching the key', async () => {
    const client = mount();
    api.put.mockResolvedValue({ data: payload({ ...info, connected: true }) });
    api.delete.mockResolvedValue({ data: payload(info) });
    fireEvent.click(await screen.findByText('Connect'));
    const input = await screen.findByLabelText('Gemini API key');
    expect(input).toHaveAttribute('type', 'password');
    const key = 'fake-credential-for-test-only';
    fireEvent.change(input, { target: { value: key } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify & connect' }));
    expect(input).toHaveValue('');
    expect(api.put).toHaveBeenCalledWith(path, { apiKey: key });
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(JSON.stringify(client.getQueriesData({}))).not.toContain(key);
    expect(client.getMutationCache().getAll()).toHaveLength(0);
    fireEvent.click(screen.getByText('Disconnect'));
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Remove key'));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith(path));
    expect(await screen.findByText('Not connected')).toBeInTheDocument();
  });

  it('does not show owner controls to other members', async () => {
    mount({ ...info, connected: true, canManage: false });
    await screen.findByText('Connected');
    expect(screen.queryByText('Disconnect')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Replacement API key')).not.toBeInTheDocument();
  });

  it('preserves a working connection when verification fails and hides sensitive errors', async () => {
    mount({ ...info, connected: true });
    const key = 'fake-secret-error-context';
    api.put.mockRejectedValue(new Error(key));
    fireEvent.click(await screen.findByText('Replace key'));
    const input = await screen.findByLabelText('Gemini API key');
    fireEvent.change(input, { target: { value: key } });
    fireEvent.click(screen.getByText('Verify & replace'));
    expect(await screen.findByRole('alert')).not.toHaveTextContent(key);
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('only offers workspace billing when connected and explicitly selected', () => {
    const props = { selectedProvider: 'gemini' as const, onSelectProvider: vi.fn() };
    const view = render(<ModelSelector {...props} />);
    fireEvent.click(screen.getByRole('button', { name: /Select provider/ }));
    expect(screen.queryByText('Gemini (workspace)')).not.toBeInTheDocument();
    view.rerender(
      <ModelSelector {...props} workspaceProviders={[{ id: 'gemini', name: 'Gemini' }]} />,
    );
    expect(props.onSelectProvider).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Gemini (workspace)'));
    expect(props.onSelectProvider).toHaveBeenCalledWith('workspace-gemini');
  });
});
