import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import PageLayout from '../layout/PageLayout/PageLayout';
import { useDocumentTitle } from './useDocumentTitle';

function Titled({ title }: { title: string }): null {
  useDocumentTitle(title);
  return null;
}

afterEach(() => {
  cleanup();
  document.title = 'Little Town';
});

// WCAG 2.4.2: every page needs a title that tells it apart from the others in a tab list.
describe('document title', () => {
  it('names the page and the clan', () => {
    render(<Titled title="Recover your account" />);
    expect(document.title).toBe('Recover your account | Little Town');
  });

  it('restores the previous title when the page unmounts', () => {
    const view = render(<Titled title="Recover your account" />);
    view.unmount();
    expect(document.title).toBe('Little Town');
  });

  it('follows a title change on the same page', () => {
    const view = render(<Titled title="Checking your invite" />);
    view.rerender(<Titled title="You're invited!" />);
    expect(document.title).toBe("You're invited! | Little Town");
  });

  it('is set by any page that gives PageLayout a title', () => {
    render(<PageLayout title="Something went wrong" />);
    expect(document.title).toBe('Something went wrong | Little Town');
  });
});
