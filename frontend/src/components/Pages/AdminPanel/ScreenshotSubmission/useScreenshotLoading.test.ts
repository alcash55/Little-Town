import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useScreenshotLoading } from './useScreenshotLoading';

describe('useScreenshotLoading', () => {
  it('fetches the queue again when a refresh is asked for during a refresh', async () => {
    let finish = (): void => undefined;
    const fetchPending = vi.fn(() => Promise.resolve());
    const idle = () => Promise.resolve();
    const options = {
      fetchPending,
      fetchUnattributed: idle,
      fetchTeamsAndBoard: idle,
      fetchPlayers: idle,
    };
    const { result } = renderHook(() => useScreenshotLoading(options));
    await waitFor(() => expect(result.current.loading).toBe(false));
    fetchPending.mockClear();
    fetchPending.mockImplementation(
      () =>
        new Promise<void>((done) => {
          finish = done;
        }),
    );

    act(() => void result.current.refresh());
    act(() => void result.current.refresh());
    expect(fetchPending).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    expect(fetchPending).toHaveBeenCalledTimes(2);
    expect(result.current.refreshing).toBe(true);

    await act(async () => finish());
    expect(result.current.refreshing).toBe(false);
  });
});
