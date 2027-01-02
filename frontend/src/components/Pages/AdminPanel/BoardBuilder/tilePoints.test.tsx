import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { getContrastRatio } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../../layout/Theme';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import BoardBuilder from './BoardBuilder';

vi.mock('../../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

const zulrah = { type: 'Kill Count', task: 'Zulrah', points: 10, killCount: 5 };
let board: object[];

beforeEach(() => {
  board = [zulrah];
  localStorage.clear();
  sessionStorage.setItem('osrs:items', '[]');
  vi.mocked(fetchWithAuth).mockImplementation(async (url: string) => {
    const bodies: Array<[path: string, body: object]> = [
      ['/bingo/details', { data: { id: 'event', boardSize: 1 } }],
      ['/bingo/board', { data: board }],
    ];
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

const type = (field: HTMLElement, value: string) => fireEvent.change(field, { target: { value } });

const errorOf = (field: HTMLElement) => {
  const id = field.getAttribute('aria-describedby');
  return field.getAttribute('aria-invalid') === 'true' && id
    ? document.getElementById(id)?.textContent
    : undefined;
};

const pointsMessage = 'Enter a whole number of 0 or more.';
const amountMessage = 'Enter a whole number of 1 or more.';

const addButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Add Tile' });

async function openEditDialog() {
  fireEvent.click(screen.getByRole('button', { name: /edit/i }));
  const dialog = within(await screen.findByRole('dialog'));
  return { dialog, save: dialog.getByRole<HTMLButtonElement>('button', { name: 'Save' }) };
}

async function saveBoard(expected: object[]): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: 'Update Board' }));
  await waitFor(() =>
    expect(vi.mocked(fetchWithAuth)).toHaveBeenCalledWith(
      expect.stringContaining('/bingo/board'),
      expect.objectContaining({ body: JSON.stringify(expected) }),
    ),
  );
}

it('shows an error when the points for a new tile are cleared', async () => {
  await renderBuilder();
  const points = screen.getByRole<HTMLInputElement>('spinbutton', { name: /Tile Points/ });
  type(screen.getByRole('combobox', { name: /Boss|Activity|Kill/ }), 'Vorkath');
  type(screen.getByRole('spinbutton', { name: /Number of Kills/ }), '5');
  expect(errorOf(points)).toBeUndefined();

  type(points, '5');
  type(points, '');
  expect(points.value).toBe('');
  expect(errorOf(points)).toBe(pointsMessage);
  expect(addButton().disabled).toBe(true);

  // A free space is worth nothing, so a typed 0 is fine.
  type(points, '0');
  expect(errorOf(points)).toBeUndefined();
  expect(addButton().disabled).toBe(false);

  // Clearing the form starts over, so there is nothing to complain about yet.
  fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(errorOf(points)).toBeUndefined();
});

it('saves an edited tile worth 0 points but not one with blank points', async () => {
  await renderBuilder();
  const { dialog, save } = await openEditDialog();
  const points = dialog.getByRole<HTMLInputElement>('spinbutton', { name: /Points/ });

  for (const value of ['', '-1', '1.5']) {
    type(points, value);
    expect(points.value).toBe(value);
    expect(errorOf(points)).toBe(pointsMessage);
    expect(save.disabled).toBe(true);
  }

  type(points, '0');
  expect(errorOf(points)).toBeUndefined();
  fireEvent.click(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await saveBoard([{ ...zulrah, points: 0 }]);
});

const tileKinds = [
  {
    type: 'Kill Count',
    field: 'killCount',
    task: /Boss|Activity|Kill/,
    newLabel: /Number of Kills/,
    editLabel: /Kill Count/,
  },
  {
    type: 'Experience',
    field: 'experience',
    task: /Skill/,
    newLabel: /Total Experience/,
    editLabel: /Experience/,
  },
  {
    type: 'Drops',
    field: 'dropsAmount',
    task: /Item|Drop/,
    newLabel: /How many drops/,
    editLabel: /Drops Amount/,
  },
];

it.each(tileKinds)('asks for the amount of a new $type tile again once cleared', async (kind) => {
  await renderBuilder();
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Type/ }));
  fireEvent.click(await screen.findByRole('option', { name: kind.type }));
  type(screen.getByRole('combobox', { name: kind.task }), 'Vorkath');
  type(screen.getByRole('spinbutton', { name: /Tile Points/ }), '5');
  const amount = screen.getByRole<HTMLInputElement>('spinbutton', { name: kind.newLabel });
  expect(errorOf(amount)).toBeUndefined();
  type(amount, '5');
  expect(addButton().disabled).toBe(false);

  for (const value of ['', '0', '-1', '1.5']) {
    type(amount, value);
    expect(amount.value).toBe(value);
    expect(errorOf(amount)).toBe(amountMessage);
    expect(addButton().disabled).toBe(true);
  }
});

it.each(tileKinds)('does not save an edited $type tile without its amount', async (kind) => {
  const saved = { type: kind.type, task: 'Zulrah', points: 10, [kind.field]: 5, note: 'keep' };
  board = [saved];
  await renderBuilder();
  const { dialog, save } = await openEditDialog();
  const amount = dialog.getByRole<HTMLInputElement>('spinbutton', { name: kind.editLabel });

  for (const value of ['', '0', '-1', '1.5']) {
    type(amount, value);
    expect(amount.value).toBe(value);
    expect(errorOf(amount)).toBe(amountMessage);
    expect(save.disabled).toBe(true);
  }

  type(amount, '7');
  expect(errorOf(amount)).toBeUndefined();
  fireEvent.click(save);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await saveBoard([{ ...saved, [kind.field]: 7 }]);
});

it('keeps the red text of the edit dialog readable', async () => {
  await renderBuilder();
  const { dialog } = await openEditDialog();
  type(dialog.getByRole('spinbutton', { name: /Points/ }), '');

  const redText = [
    dialog.getByText(pointsMessage),
    dialog.getByText('Points', { selector: 'label' }),
    dialog.getByRole('button', { name: 'Cancel' }),
  ];
  for (const element of redText) {
    const { color } = getComputedStyle(element);
    // The dialog surface composites to #20251e.
    expect(getContrastRatio(color, '#20251e'), `${element.textContent} ${color}`).toBeGreaterThan(
      4.5,
    );
  }
});
