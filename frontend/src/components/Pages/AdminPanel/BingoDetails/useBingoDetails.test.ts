import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useBingoDetails } from './useBingoDetails';
import { areTeamsValid, needsFutureStart, stepBlockMessage } from './bingoWizard';

// Every request goes through fetchWithAuth — mocked so these tests never
// touch the network (same convention as useScreenshotSubmission.test.ts /
// useBingoOverview.test.ts).
vi.mock('../../../../utils/fetchWithAuth', () => ({
  fetchWithAuth: vi.fn(),
}));

import { fetchWithAuth } from '../../../../utils/fetchWithAuth';

const mockedFetchWithAuth = vi.mocked(fetchWithAuth);

interface ResponseBody {
  success?: boolean;
  error?: string;
  code?: string;
  data?: object | null;
}

const jsonResponse = (status: number, body: ResponseBody): Response =>
  new Response(JSON.stringify(body), { status });

beforeEach(() => {
  mockedFetchWithAuth.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// Direct regression coverage for the prod incident: a 403 on the mount-time
// "existing bingo" GET must surface as a permission-denied state, never as
// the same "isBingo: false" shape a genuine 200-with-no-bingo response
// produces — those two cases used to be indistinguishable to the page.
describe('useBingoDetails — 403 -> permission-state mapping (bug-report investigation, prod incident)', () => {
  it('sets permissionDenied and leaves isBingo false when the existing-bingo GET 403s', async () => {
    mockedFetchWithAuth.mockResolvedValue(
      jsonResponse(403, { error: 'User role user is not authorized to access this route' }),
    );

    const { result } = renderHook(() => useBingoDetails());

    await waitFor(() => expect(result.current.permissionDenied).toBe(true));
    expect(result.current.isBingo).toBe(false);
    expect(result.current.loadError).toBeNull();
  });

  it('does NOT set permissionDenied for a genuine "no active bingo" 404', async () => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse(404, { error: 'Not found' }));

    const { result } = renderHook(() => useBingoDetails());

    await waitFor(() => expect(result.current.isBingo).toBe(false));
    expect(result.current.permissionDenied).toBe(false);
    expect(result.current.loadError).toBeNull();
  });

  it('surfaces a real (non-permission) failure as loadError, distinct from permissionDenied', async () => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse(500, { error: 'Database unavailable' }));

    const { result } = renderHook(() => useBingoDetails());

    await waitFor(() => expect(result.current.loadError).toBe('Database unavailable (HTTP 500)'));
    expect(result.current.permissionDenied).toBe(false);
  });

  it('populates the form and clears permissionDenied on a successful 200', async () => {
    mockedFetchWithAuth.mockResolvedValue(
      jsonResponse(200, {
        data: {
          id: 'bingo-1',
          name: 'Summer Bingo',
          status: 'active',
          boardSize: 16,
          startDate: '2026-07-01T00:00:00.000Z',
          endDate: '2026-08-01T00:00:00.000Z',
          numberOfTeams: 2,
          teams: ['Red', 'Blue'],
          tasks: [],
        },
      }),
    );

    const { result } = renderHook(() => useBingoDetails());

    await waitFor(() => expect(result.current.isBingo).toBe(true));
    expect(result.current.permissionDenied).toBe(false);
    expect(result.current.bingoName).toBe('Summer Bingo');
    // Captured for useBingoLifecycle (End Early/Delete/Clone) — the create
    // form's fields alone don't carry the bingo's real id/status.
    expect(result.current.bingoId).toBe('bingo-1');
    expect(result.current.bingoStatus).toBe('active');
  });

  // Regression coverage for the useBingoLifecycle wiring: after a
  // destructive/lifecycle action (e.g. Delete), BingoLifecycle calls
  // refetchBingo to reset this form to whatever's left — a 404 there means
  // "nothing left", and the id/status captured above must reset with it,
  // not linger and point BingoLifecycle at a bingo that no longer exists.
  //
  // Direct regression for a bug caught in browser verification: the first
  // version of this reset only cleared isBingo/bingoId/bingoStatus, leaving
  // the just-deleted bingo's name/dates/board size/teams sitting on screen
  // right next to the "Add Bingo Details" button — a stale identity behind
  // a button that reads as "create fresh".
  it('refetchBingo clears every field (not just bingoId/bingoStatus/isBingo) when the bingo it pointed at is gone', async () => {
    mockedFetchWithAuth.mockResolvedValueOnce(
      jsonResponse(200, {
        data: {
          id: 'bingo-1',
          name: 'Summer Bingo',
          status: 'draft',
          boardSize: 16,
          startDate: '2026-07-01T00:00:00.000Z',
          endDate: '2026-08-01T00:00:00.000Z',
          numberOfTeams: 2,
          teams: ['Red', 'Blue'],
          tasks: [],
        },
      }),
    );

    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.bingoId).toBe('bingo-1'));

    mockedFetchWithAuth.mockResolvedValueOnce(jsonResponse(404, {}));
    await act(async () => {
      await result.current.refetchBingo();
    });

    expect(result.current.isBingo).toBe(false);
    expect(result.current.bingoId).toBeNull();
    expect(result.current.bingoStatus).toBeUndefined();
    // The part the first fix missed:
    expect(result.current.bingoName).toBe('');
    expect(result.current.startDate).toBe('');
    expect(result.current.endDate).toBe('');
    expect(result.current.boardSize).toBe(16);
    expect(result.current.numberOfTeams).toBe(3);
    expect(result.current.teamNames).toEqual([]);
  });
});

describe('useBingoDetails — error-message formatting on submit (bug-report investigation, prod incident)', () => {
  it('carries the HTTP status and server message when creating bingo details fails with a 403 and empty body', async () => {
    // GET on mount: no existing bingo.
    mockedFetchWithAuth.mockResolvedValueOnce(jsonResponse(404, {}));
    // POST on submit: 403 with an empty body and no reason phrase — exactly
    // the shape that produced "Failed to send bingo details: " in prod.
    mockedFetchWithAuth.mockResolvedValueOnce(new Response('', { status: 403, statusText: '' }));

    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(false));

    act(() => {
      result.current.setBingoName('Test Bingo');
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(result.current.submitError).toBe('Failed to create bingo details (HTTP 403)');
    expect(result.current.submitError).not.toMatch(/:\s*$/);
    expect(result.current.submitted).toBe(false);
  });

  it('surfaces the server error body verbatim (with status) when creation fails with a real error', async () => {
    mockedFetchWithAuth.mockResolvedValueOnce(jsonResponse(404, {}));
    mockedFetchWithAuth.mockResolvedValueOnce(
      jsonResponse(400, { error: 'End date must be after start date' }),
    );

    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(false));

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(result.current.submitError).toBe('End date must be after start date (HTTP 400)');
  });
});

describe('event date entry', () => {
  it('clears incomplete dates without throwing when the date picker returns Invalid Date', async () => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse(404, { error: 'Not found' }));
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(mockedFetchWithAuth).toHaveBeenCalled());
    act(() => result.current.handleStartDateChange(new Date('2026-12-01')));
    expect(() =>
      act(() => result.current.handleStartDateChange(new Date('invalid'))),
    ).not.toThrow();
    expect(result.current.startDate).toBe('');
    expect(() => act(() => result.current.handleEndDateChange(new Date('invalid')))).not.toThrow();
    expect(result.current.endDate).toBe('');
  });
});

describe('creating an event', () => {
  it('loads the saved identity so the next save updates the event instead of creating another draft', async () => {
    let created = false;
    const saved = {
      id: 'new-event',
      name: 'New event',
      status: 'draft',
      boardSize: 16,
      numberOfTeams: 2,
      teams: ['North', 'South'],
      startDate: '2099-12-01T20:00:00.000Z',
      endDate: '2099-12-15T20:00:00.000Z',
      tasks: [],
    };
    mockedFetchWithAuth.mockImplementation(async (_url, init) => {
      if (init?.method === 'POST') created = true;
      return jsonResponse(200, { data: created ? saved : null });
    });
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(mockedFetchWithAuth).toHaveBeenCalled());
    act(() => {
      result.current.setBingoName(saved.name);
      result.current.handleStartDateChange(new Date(saved.startDate));
      result.current.handleEndDateChange(new Date(saved.endDate));
      result.current.setNumberOfTeams(2);
      result.current.handleTeamNameChange(0, 'North');
    });
    act(() => result.current.handleTeamNameChange(1, 'South'));
    await act(() => result.current.handleSubmit());
    expect(result.current.bingoId).toBe('new-event');
    expect(result.current.isBingo).toBe(true);
    await act(() => result.current.handleSubmit());
    expect(
      mockedFetchWithAuth.mock.calls.filter(([, init]) => init?.method === 'POST'),
    ).toHaveLength(1);
    expect(
      mockedFetchWithAuth.mock.calls.filter(([, init]) => init?.method === 'PUT'),
    ).toHaveLength(1);
  });
});

describe('event date handling', () => {
  beforeEach(() => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse(404, {}));
  });

  it('submits local date selections as the same UTC instants', async () => {
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(mockedFetchWithAuth).toHaveBeenCalledOnce());
    const start = new Date(2027, 2, 14, 10, 30);
    const end = new Date(2027, 2, 15, 18, 45);
    act(() => {
      result.current.setBingoName('Date regression');
      result.current.handleTeamNameChange(0, 'Red');
      result.current.handleStartDateChange(start);
    });
    act(() => result.current.handleEndDateChange(end));
    expect(result.current.isFormValid).toBe(true);
    mockedFetchWithAuth.mockResolvedValueOnce(jsonResponse(200, {}));
    await act(() => result.current.handleSubmit());
    expect(mockedFetchWithAuth).toHaveBeenCalledWith(
      expect.stringContaining('/bingo/details'),
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Date regression',
          start: start.toISOString(),
          end: end.toISOString(),
          size: 16,
          numberOfTeams: 3,
          teams: ['Red'],
        }),
      }),
    );
  });

  it('clears an earlier end when start advances, and permits clearing either required date', async () => {
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(mockedFetchWithAuth).toHaveBeenCalledOnce());
    act(() => result.current.handleStartDateChange(new Date('2027-01-01T12:00:00Z')));
    act(() => result.current.handleEndDateChange(new Date('2027-01-02T12:00:00Z')));
    act(() => result.current.handleStartDateChange(new Date('2027-01-03T12:00:00Z')));
    expect(result.current.endDate).toBe('');
    expect(result.current.isFormValid).toBe(false);
    act(() => result.current.handleStartDateChange(null));
    act(() => result.current.handleEndDateChange(null));
    expect(result.current.startDate).toBe('');
    expect(result.current.endDate).toBe('');
  });

  it('retains existing dates with offsets when modifying another field', async () => {
    const existing = {
      id: 'local-fixture',
      name: 'Existing',
      status: 'active',
      startDate: '2026-10-25T10:30:00-04:00',
      endDate: '2026-11-02T18:45:00-05:00',
      boardSize: 16,
      numberOfTeams: 2,
      teams: ['Red', 'Blue'],
      tasks: [],
    };
    mockedFetchWithAuth.mockImplementation(async () => jsonResponse(200, { data: existing }));
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(true));
    act(() => result.current.setBingoName('Renamed'));
    await act(() => result.current.handleSubmit());
    expect(mockedFetchWithAuth).toHaveBeenCalledWith(
      expect.stringContaining('/bingo/local-fixture'),
      expect.objectContaining({
        body: JSON.stringify({
          name: 'Renamed',
          startDate: existing.startDate,
          endDate: existing.endDate,
          boardSize: 16,
          numberOfTeams: 2,
          teams: ['Red', 'Blue'],
        }),
      }),
    );
  });
});

describe('useBingoDetails — team names filled out of order', () => {
  it('does not treat a skipped team name as filled in', async () => {
    mockedFetchWithAuth.mockResolvedValue(jsonResponse(404, { error: 'Not found' }));
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(false));

    act(() => result.current.setNumberOfTeams(3));
    act(() => result.current.handleTeamNameChange(0, 'Red'));
    act(() => result.current.handleTeamNameChange(2, 'Blue'));

    const fields = {
      bingoName: 'Winter',
      startDate: '2099-01-01T00:00:00.000Z',
      endDate: '2099-01-02T00:00:00.000Z',
      numberOfTeams: result.current.numberOfTeams,
      teamNames: result.current.teamNames,
      needsFutureStart: needsFutureStart(result.current.isBingo, result.current.bingoStatus),
    };
    expect(areTeamsValid(fields)).toBe(false);
    expect(stepBlockMessage(2, fields)).toBe('Give every team a name before reviewing.');
  });
});

describe('useBingoDetails — success banner after a later failed save', () => {
  it('hides "saved" once a second save fails', async () => {
    const existing = {
      id: 'b1',
      name: 'Existing',
      status: 'draft',
      startDate: '2099-01-01T00:00:00.000Z',
      endDate: '2099-01-02T00:00:00.000Z',
      boardSize: 16,
      numberOfTeams: 2,
      teams: ['Red', 'Blue'],
      tasks: [],
    };
    let saves = 0;
    mockedFetchWithAuth.mockImplementation(async (_url, init) => {
      if (init?.method !== 'PUT') return jsonResponse(200, { data: existing });
      saves += 1;
      return saves === 1
        ? jsonResponse(200, { data: {} })
        : jsonResponse(500, { error: 'Database unavailable' });
    });
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(true));
    await act(() => result.current.handleSubmit());
    expect(result.current.submitted).toBe(true);

    await act(() => result.current.handleSubmit());

    expect(result.current.submitError).toBe('Database unavailable (HTTP 500)');
    expect(result.current.submitted).toBe(false);
  });
});

describe('useBingoDetails — saved banner', () => {
  it('hides the saved banner once the admin edits the form again', async () => {
    const existing = {
      id: 'local-fixture',
      name: 'Existing',
      status: 'draft',
      startDate: '2099-10-25T10:30:00.000Z',
      endDate: '2099-11-02T18:45:00.000Z',
      boardSize: 16,
      numberOfTeams: 2,
      teams: ['Red', 'Blue'],
      tasks: [],
    };
    mockedFetchWithAuth.mockImplementation(async () => jsonResponse(200, { data: existing }));
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(true));

    act(() => result.current.setBingoName('Renamed'));
    await act(() => result.current.handleSubmit());
    expect(result.current.submitted).toBe(true);

    act(() => result.current.setBingoName('Renamed again'));
    expect(result.current.submitted).toBe(false);
  });
});

describe('useBingoDetails: saved banner and edits around a save', () => {
  const existing = {
    id: 'local-fixture',
    name: 'Existing',
    status: 'draft',
    startDate: '2099-10-25T10:30:00.000Z',
    endDate: '2099-11-02T18:45:00.000Z',
    boardSize: 16,
    numberOfTeams: 2,
    teams: ['Red', 'Blue'],
    tasks: [],
  };

  /** Serves `existing` once it is there, and holds every POST and PUT until `release` runs. */
  function holdSaves(alreadyExists: boolean): { release: () => void } {
    let exists = alreadyExists;
    const gate = Promise.withResolvers<undefined>();
    mockedFetchWithAuth.mockImplementation(async (_url, init) => {
      if (init?.method === 'POST' || init?.method === 'PUT') {
        await gate.promise;
        exists = true;
      }
      return jsonResponse(200, { data: exists ? existing : null });
    });
    return { release: () => gate.resolve(undefined) };
  }

  it('hides the saved banner when the form is cleared', async () => {
    holdSaves(true).release();
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(true));
    await act(() => result.current.handleSubmit());
    expect(result.current.submitted).toBe(true);

    act(() => result.current.clearBingo());

    expect(result.current.bingoName).toBe('');
    expect(result.current.submitted).toBe(false);
  });

  it.each([
    ['an update', true],
    ['a new bingo', false],
  ])('keeps an edit made during %s and does not call it saved', async (_label, exists) => {
    const saves = holdSaves(exists);
    const { result } = renderHook(() => useBingoDetails());
    await waitFor(() => expect(result.current.isBingo).toBe(exists));
    act(() => result.current.setBingoName('First name'));
    let saving = Promise.resolve();
    act(() => {
      saving = result.current.handleSubmit();
    });
    act(() => result.current.setBingoName('Typed during the save'));
    await act(async () => {
      saves.release();
      await saving;
    });

    expect(result.current.bingoId).toBe('local-fixture');
    expect(result.current.bingoName).toBe('Typed during the save');
    expect(result.current.submitted).toBe(false);
  });
});
