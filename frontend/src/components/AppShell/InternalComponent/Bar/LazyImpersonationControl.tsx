import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import ReplayIcon from '@mui/icons-material/Replay';
import type { ImpersonationTarget } from '../../../../utils/impersonation';

interface ControlProps {
  activeTarget: ImpersonationTarget | null;
  onActivate: (target: ImpersonationTarget) => void;
  onClear: () => void;
}

// Lazy: pulls in @mui/material's Autocomplete, which only ever renders for
// admins. Splitting it out keeps Autocomplete's weight out of the app shell
// chunk every visitor downloads on first paint.
// React.lazy caches a rejected import for good, so a retry needs a new one.
const loadControl = () =>
  lazy(() =>
    import('../Impersonation/ImpersonationControl').then((m) => ({
      default: m.ImpersonationControl,
    })),
  );

interface BoundaryProps {
  onRetry: () => void;
  children: ReactNode;
}

// Without this, a failed chunk reaches the route error boundary and an admin
// loses the whole app over one toolbar button.
class ChunkFailureBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <Tooltip title="Impersonation failed to load. Select to retry.">
        <IconButton
          aria-label="Impersonation failed to load. Retry."
          size="large"
          onClick={this.props.onRetry}
        >
          <ReplayIcon />
        </IconButton>
      </Tooltip>
    );
  }
}

export function LazyImpersonationControl(props: ControlProps): React.JSX.Element {
  const [attempt, setAttempt] = useState({ id: 0, Control: loadControl() });
  const { id, Control } = attempt;
  return (
    <ChunkFailureBoundary
      key={id}
      onRetry={() => setAttempt({ id: id + 1, Control: loadControl() })}
    >
      {/* fallback={null}: this is a single icon button in a fixed-size toolbar
          slot, not a page. A skeleton would just be layout noise. */}
      <Suspense fallback={null}>
        <Control {...props} />
      </Suspense>
    </ChunkFailureBoundary>
  );
}
