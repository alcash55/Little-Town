import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../../layout/Theme';
import SideBar from './SideBar';

vi.mock('../../../Onboarding', () => ({
  useOnboarding: () => ({ showIntro: () => undefined, canShowIntro: false }),
}));

afterEach(cleanup);

// WCAG 4.1.2: the mobile drawer is a modal dialog, and a dialog needs a name.
describe('SideBar on mobile', () => {
  it('names the drawer dialog', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <SideBar
            loading={false}
            openSidebar
            setOpenSidebar={() => undefined}
            sidebarItems={[]}
            width={280}
            desktop={false}
          />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByRole('dialog', { name: 'Site menu' })).toBeTruthy();
  });
});
