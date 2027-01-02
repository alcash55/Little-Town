import { useEffect } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Autocomplete, Drawer, Menu, MenuItem, Popover, TextField } from '@mui/material';
import { Link, MemoryRouter, useNavigate, type NavigateFunction } from 'react-router-dom';
import { useRouteDrawer } from './useRouteDrawer';

// Real MUI overlays on purpose: the claim rule reads the classes and roles they render.
type Overlay = 'menu' | 'picker' | 'none';

let navigateTo: NavigateFunction | null = null;

function CaptureNavigate() {
  const navigate = useNavigate();
  useEffect(() => {
    navigateTo = navigate;
  }, [navigate]);
  return null;
}

function Harness({ overlay }: { overlay: Overlay }) {
  const { openSidebar, setOpenSidebar, content } = useRouteDrawer();
  return (
    <>
      <CaptureNavigate />
      <button onClick={() => setOpenSidebar(true)}>Toggle sidebar</button>
      {/* Same shape as the shell's sidebar: a modal drawer whose links close it on click. */}
      <Drawer id="sidebar" open={openSidebar} onClose={() => setOpenSidebar(false)}>
        <Link to="/drawer-target" onClick={() => setOpenSidebar(false)}>
          Drawer link
        </Link>
      </Drawer>
      <main id="main-content" ref={content} tabIndex={-1}>
        <Link to="/page-target">Page link</Link>
      </main>
      {overlay === 'picker' && (
        <Popover open anchorEl={document.body}>
          <Autocomplete
            options={['alpha', 'beta']}
            renderInput={(params) => <TextField {...params} label="Search users" autoFocus />}
          />
        </Popover>
      )}
      {overlay === 'menu' && (
        <Menu open anchorEl={document.body}>
          <MenuItem>Role: admin</MenuItem>
          <MenuItem>Logout</MenuItem>
        </Menu>
      )}
    </>
  );
}

const show = (overlay: Overlay) =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Harness overlay={overlay} />
    </MemoryRouter>,
  );

// A route change the overlay's user did not click: a lazy page landing late, or browser Back.
const navigateUnprompted = async () => {
  await act(async () => {
    await navigateTo?.('/late');
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
};

afterEach(() => {
  cleanup();
  navigateTo = null;
});

describe('focus after a route change', () => {
  it('keeps the text and focus in an open picker', async () => {
    show('picker');
    const input = screen.getByRole('combobox', { name: 'Search users' });
    input.focus();
    fireEvent.change(input, { target: { value: 'al' } });
    await navigateUnprompted();
    expect(document.activeElement).toBe(input);
    expect(input).toHaveProperty('value', 'al');
  });

  it('does not move focus to the main region while a menu is open', async () => {
    show('menu');
    let mainFocused = false;
    document.getElementById('main-content')?.addEventListener('focus', () => (mainFocused = true));
    const logout = screen.getByRole('menuitem', { name: 'Logout' });
    logout.focus();
    await navigateUnprompted();
    expect(mainFocused).toBe(false);
    expect(document.activeElement).toBe(logout);
  });

  it('moves focus to main after a link in the open sidebar drawer', async () => {
    show('none');
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    toggle.focus();
    fireEvent.click(toggle);
    const link = await screen.findByRole('link', { name: 'Drawer link' });
    link.focus();
    fireEvent.click(link);
    await waitFor(() => expect(document.activeElement?.id).toBe('main-content'));
  });

  it('moves focus to main after a link in the page', async () => {
    show('none');
    const link = screen.getByRole('link', { name: 'Page link' });
    link.focus();
    fireEvent.click(link);
    await waitFor(() => expect(document.activeElement?.id).toBe('main-content'));
  });
});
