import { Stack, SxProps, Theme } from '@mui/material';
import { ReactNode } from 'react';
import { PageAlerts } from './PageAlerts';
import { PageNoPermission } from './PageNoPermission';
import { useDocumentTitle } from '../../utils/useDocumentTitle';
import { PageTitle } from './PageTitle';

interface PageLayoutProps {
  children?: ReactNode;
  /** Page heading — omit for pages that define their own title in children */
  title?: string;
  /** Success message shown in a green Alert after submit e.g. 'Details saved!' */
  successMessage?: string;
  /** Show the pre-existing data warning alert */
  showExistingWarning?: boolean;
  /** Custom warning message — defaults to a sensible fallback */
  warningMessage?: string;
  /** Surface API errors */
  error?: string | null;
  /**
   * A gating GET for this page came back 401/403 — render a clear
   * "no permission" state in place of `children` instead of whatever empty
   * form/list state the page would otherwise show (bug-report investigation,
   * prod incident: a swallowed 403 on admin pages was indistinguishable from
   * "nothing exists yet", which is how an admin-only page ended up looking
   * safe to fill in and submit for a caller who never had access). Takes
   * precedence over `children` entirely — the underlying data was never
   * fetched, so there is nothing legitimate to show alongside it.
   */
  permissionDenied?: boolean;
  /** Show the success alert after submit */
  submitted?: boolean;
  /**
   * Max width of the content column. Defaults to 500px (forms).
   * Use 'full' for grids, charts, or drag-and-drop layouts.
   */
  maxWidth?: number | 'full';
  /**
   * 'top'    — content starts at the top (default, suits forms)
   * 'center' — retained for callers; states stay beside the page heading
   */
  align?: 'top' | 'center';
  /** Extra sx on the inner content column */
  contentSx?: SxProps<Theme>;
}

const SECTION_SX: SxProps<Theme> = {
  width: '100%',
  justifyContent: 'flex-start',
  alignItems: 'stretch',
  bgcolor: 'background.default',
  p: { xs: 2.5, sm: 4, lg: 5 },
  boxSizing: 'border-box',
  maxWidth: 1440,
  mx: 'auto',
  minWidth: 0,
};

function PageLayout(props: PageLayoutProps): React.JSX.Element {
  const {
    children,
    title,
    permissionDenied = false,
    maxWidth = 500,
    align = 'top',
    contentSx,
  } = props;
  useDocumentTitle(title);
  const contentMaxWidth = maxWidth === 'full' ? '100%' : maxWidth;

  return (
    <Stack component="section" data-content-align={align} sx={SECTION_SX}>
      <Stack
        spacing={3}
        sx={[
          { width: '100%', maxWidth: contentMaxWidth, mx: 'auto', alignItems: 'stretch' },
          ...(Array.isArray(contentSx) ? contentSx : [contentSx]),
        ]}
      >
        <PageTitle title={title} />
        {permissionDenied ? (
          <PageNoPermission />
        ) : (
          <>
            <PageAlerts
              maxWidth={maxWidth === 'full' ? 500 : contentMaxWidth}
              showExistingWarning={props.showExistingWarning ?? false}
              warningMessage={props.warningMessage}
              successMessage={props.successMessage}
              submitted={props.submitted ?? false}
              error={props.error}
            />
            {children}
          </>
        )}
      </Stack>
    </Stack>
  );
}

export default PageLayout;
