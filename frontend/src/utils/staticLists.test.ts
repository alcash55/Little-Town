import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { fetchWithAuth } from './fetchWithAuth';

const mockedFetch = vi.mocked(fetchWithAuth);

beforeEach(() => {
  vi.resetModules();
  sessionStorage.clear();
  mockedFetch.mockReset();
  mockedFetch.mockImplementation(async () => new Response(JSON.stringify(['Attack'])));
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('skill and activity lists with the shipped .env.example', () => {
  it.each([
    { list: 'skills', path: './getSkills', name: 'getSkills' },
    { list: 'activities', path: './getActivities', name: 'getActivities' },
  ])('requests the $list list from the local backend when VITE_BASEURL is empty', async (c) => {
    // .env.example ships VITE_BASEURL= (empty). An empty value is not "unset",
    // so `??` left the URL relative and the dev server answered with HTML.
    vi.stubEnv('VITE_BASEURL', '');
    vi.resetModules();
    const loaded: Record<string, () => Promise<string[]>> = await import(/* @vite-ignore */ c.path);

    await loaded[c.name]();

    expect(mockedFetch.mock.calls[0][0]).toMatch(/^http:\/\/localhost:8081\/api\//);
  });
});
