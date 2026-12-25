import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../../layout/Theme';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import BoardBuilder from './BoardBuilder';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

const zulrah = { type: 'Kill Count', task: 'Zulrah', points: 10, killCount: 5 };
const bodies: Array<[path: string, body: object]> = [
  ['/bingo/details', { data: { id: 'event', boardSize: 1 } }],
  ['/bingo/board', { data: [zulrah] }],
];

beforeEach(() => {
  localStorage.clear();
  sessionStorage.setItem('osrs:items', '[]');
  vi.mocked(fetchWithAuth).mockImplementation(async (url: string) => {
    const [, body] = bodies.find(([path]) => url.includes(path)) ?? ['', []];
    return new Response(JSON.stringify(body), {
      headers: { 'content-type': 'application/json' },
    });
  });
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

async function renderBuilder(): Promise<void> {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <BoardBuilder />
      </MemoryRouter>
    </ThemeProvider>,
  );
  await screen.findByText('1 / 1 tiles added');
}

const type = (field: HTMLElement, value: string) =>
  fireEvent.change(field, { target: { value } });

const errorOf = (field: HTMLElement) => {
  const id = field.getAttribute('aria-describedby');
  return field.getAttribute('aria-invalid') === 'true' && id
    ? document.getElementById(id)?.textContent
    : undefined;
};

const message = 'Enter a whole number of 1 or more.';

it('shows an error when the points for a new tile are cleared', async () => {
  await renderBuilder();
  const points = screen.getByRole<HTMLInputElement>('spinbutton', { name: /Tile Points/ });
  type(screen.getByRole('combobox', { name: /Boss|Activity|Kill/ }), 'Vorkath');
  type(screen.getByRole('spinbutton', { name: /Number of Kills/ }), '5');
  expect(errorOf(points)).toBeUndefined();

  type(points, '5');
  type(points, '');
  expect(points.value).toBe('');
  expect(errorOf(points)).toBe(message);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Add Tile' }).disabled).toBe(true);

  // Clearing the form starts over, so there is nothing to complain about yet.
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(errorOf(points)).toBeUndefined();
});

it('does not save an edited tile while its points are blank or 0', async () => {
  await renderBuilder();
  fireEvent.click(screen.getByRole('button', { name: /edit/i }));
  const dialog = within(await screen.findByRole('dialog'));
  const points = dialog.getByRole<HTMLInputElement>('spinbutton', { name: /Points/ });
  const save = dialog.getByRole<HTMLButtonElement>('button', { name: 'Save' });

  for (const value of ['', '0', '1.5']) {
    type(points, value);
    expect(points.value).toBe(value);
    expect(errorOf(points)).toBe(message);
    expect(save.disabled).toBe(true);
  }

  type(points, '7');
  expect(errorOf(points)).toBeUndefined();
  fireEvent.click(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  fireEvent.click(screen.getByRole('button', { name: 'Update Board' }));
  await waitFor(() =>
    expect(vi.mocked(fetchWithAuth)).toHaveBeenCalledWith(
      expect.stringContaining('/bingo/board'),
      expect.objectContaining({ body: JSON.stringify([{ ...zulrah, points: 7 }]) }),
    ),
  );
});
