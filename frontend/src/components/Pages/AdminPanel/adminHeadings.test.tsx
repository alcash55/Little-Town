import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ThemeProvider } from '../../../layout/Theme';
import { AllCaughtUp } from './ScreenshotSubmission/AllCaughtUp';
import { AttributionSection } from './ScreenshotSubmission/AttributionSection';
import type { ScreenshotSubmissionState } from './ScreenshotSubmission/useScreenshotSubmission';
import { MaintenanceJobCard } from './Maintenance/MaintenanceJobCard';
import { OverviewSection } from './BingoOverview/OverviewSection';
import { StatTile } from './BingoOverview/StatTile';
import { TimeRemainingCard } from './BingoOverview/TimeRemainingCard';
import InviteGenerator from './UserInvite/InviteGenerator';
import InviteList from './UserInvite/InviteList';

// The row card is stubbed: these tests read the section markup only.
vi.mock('./ScreenshotSubmission/UnattributedCard', () => ({ UnattributedCard: () => null }));

afterEach(cleanup);

const renderThemed = (ui: ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

// WCAG 1.3.1: every admin page has an h1 and these sit directly under it. An
// h3 here skips the h2 level, so the heading outline reads as broken.
describe('admin page heading levels', () => {
  it('puts the empty-queue title at h2', () => {
    renderThemed(<AllCaughtUp />);
    expect(screen.getByRole('heading', { name: 'All caught up' }).tagName).toBe('H2');
  });

  it('puts the attribution section title at h2', () => {
    const noop = () => {};
    const resolved = () => Promise.resolve();
    const state: ScreenshotSubmissionState = {
      pending: [],
      error: null,
      permissionDenied: false,
      unattributed: [
        {
          id: 'u1',
          tileId: null,
          tileTask: null,
          teamId: null,
          teamName: null,
          submittedBy: 'Zezima',
          approvedAt: null,
          imageUrl: null,
        },
      ],
      unattributedError: null,
      dismissUnattributedError: noop,
      teams: [],
      bingo: null,
      teamsBoardError: null,
      dismissTeamsBoardError: noop,
      players: [],
      tileOptions: [],
      boardMissingTileIds: false,
      boardHasNoDropsTiles: false,
      loading: false,
      refreshing: false,
      refresh: resolved,
      attributionSelection: {},
      setPlayerForAttribution: noop,
      attributing: null,
      attributionError: {},
      dismissAttributionError: noop,
      attribute: resolved,
      tileSelection: {},
      teamSelection: {},
      playerSelection: {},
      setTileForSubmission: noop,
      setTeamForSubmission: noop,
      setPlayerForSubmission: noop,
      reviewing: null,
      reviewError: {},
      dismissReviewError: noop,
      reviewConflict: null,
      dismissReviewConflict: () => undefined,
      approve: resolved,
      deny: resolved,
    };
    renderThemed(<AttributionSection state={state} />);
    expect(screen.getByRole('heading', { name: 'Needs Player Attribution' }).tagName).toBe('H2');
  });

  it('puts a maintenance job name at h2', () => {
    renderThemed(
      <MaintenanceJobCard
        job={{
          id: 'player-snapshot-refresh',
          name: 'Sync snapshots',
          description: 'Runs it.',
          path: '/x',
        }}
        running={false}
        onRun={() => {}}
        onDismissResult={() => {}}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Sync snapshots' }).tagName).toBe('H2');
  });

  it('puts an overview section title at h2', () => {
    renderThemed(
      <OverviewSection icon={null} title="Points by Team">
        body
      </OverviewSection>,
    );
    expect(screen.getByRole('heading', { name: 'Points by Team' }).tagName).toBe('H2');
  });

  it('puts the time remaining title at h2', () => {
    renderThemed(<TimeRemainingCard endDate="2099-01-01T00:00:00Z" isComplete={false} />);
    expect(screen.getByRole('heading', { name: 'Time Remaining' }).tagName).toBe('H2');
  });

  it('renders a stat value as text, not a heading', () => {
    renderThemed(<StatTile icon={null} label="Players" value={12} />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('12')).toBeTruthy();
  });

  // These sit beside the h2 "Recover an account" section, not inside it.
  it('puts the invite generator and list titles at h2', () => {
    renderThemed(
      <>
        <InviteGenerator
          generating={false}
          generateError={null}
          justCreated={null}
          onGenerate={() => {}}
          onDismissCreated={() => {}}
          onDismissGenerateError={() => {}}
        />
        <InviteList
          invites={[]}
          loading={false}
          error={null}
          revokingId={null}
          revokeError={null}
          onRevoke={() => {}}
          onRefresh={() => {}}
        />
      </>,
    );
    expect(screen.getByRole('heading', { name: 'Generate an invite link' }).tagName).toBe('H2');
    expect(screen.getByRole('heading', { name: 'Invites' }).tagName).toBe('H2');
  });
});
