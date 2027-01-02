import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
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
  /** The admin just pressed Retry, so the new button should keep focus. */
  refocus: boolean;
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
          autoFocus={this.props.refocus}
          onClick={this.props.onRetry}
        >
          <ReplayIcon />
        </IconButton>
      </Tooltip>
    );
  }
}

/**
 * The Retry button the admin pressed is gone once the control replaces it, which
 * drops focus to the top of the document. Mounting with the control, this puts
 * focus on the control's button instead.
 */
function FocusFirstButton({ container }: { container: RefObject<HTMLElement | null> }): null {
  useEffect(() => {
    container.current?.querySelector('button')?.focus();
  }, [container]);
  return null;
}

export function LazyImpersonationControl(props: ControlProps): React.JSX.Element {
  const [attempt, setAttempt] = useState({ id: 0, Control: loadControl() });
  const { id, Control } = attempt;
  const container = useRef<HTMLSpanElement>(null);
  return (
    <span ref={container} style={{ display: 'contents' }}>
      <ChunkFailureBoundary
        key={id}
        refocus={id > 0}
        onRetry={() => setAttempt({ id: id + 1, Control: loadControl() })}
      >
        {/* fallback={null}: this is a single icon button in a fixed-size toolbar
          slot, not a page. A skeleton would just be layout noise. */}
        <Suspense fallback={null}>
          <Control {...props} />
          {id > 0 && <FocusFirstButton container={container} />}
        </Suspense>
      </ChunkFailureBoundary>
    </span>
  );
}
