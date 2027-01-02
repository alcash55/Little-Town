import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../../../layout/Theme';
import { SideBarGroup } from './SideBarGroup';

afterEach(cleanup);

// WCAG 1.3.1: a list may only hold list items, and the links here are not items.
describe('SideBarGroup', () => {
  it('does not put links directly inside a list', () => {
    const { container } = render(
      <ThemeProvider>
        <MemoryRouter>
          <SideBarGroup
            item={{
              title: 'Admin Panel',
              href: '/AdminPanel',
              icon: null,
              children: [{ title: 'Bingo Details', href: '/AdminPanel/BingoDetails', icon: null }],
            }}
            onNavigate={() => undefined}
          />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(container.querySelectorAll('ul > a, ol > a')).toHaveLength(0);
  });
});
