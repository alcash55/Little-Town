import type { ReactElement } from 'react';
import { EndBingoDialog } from './EndBingoDialog';
import { DeleteBingoDialog } from './DeleteBingoDialog';
import { CloneBingoDialog } from './CloneBingoDialog';
import type { CloneInput } from './CloneBingoForm';
import type { BingoLifecycleState, LifecycleBingo } from './useBingoLifecycle';

export type LifecycleDialogName = 'end' | 'delete' | 'clone';

interface Props {
  bingo: LifecycleBingo;
  lc: BingoLifecycleState;
  open: LifecycleDialogName | null;
  onClose: () => void;
}

/** The three confirmation dialogs; each closes itself when its action succeeds. */
export function LifecycleDialogs({ bingo, lc, open, onClose }: Props): ReactElement {
  const confirmEnd = async (): Promise<void> => {
    if (await lc.endEarly()) onClose();
  };
  const confirmDelete = async (typedName: string): Promise<void> => {
    if (await lc.deleteBingo(typedName)) onClose();
  };
  const confirmClone = async (input: CloneInput): Promise<void> => {
    if (await lc.cloneBingo(input)) onClose();
  };

  return (
    <>
      <EndBingoDialog
        open={open === 'end'}
        bingoName={bingo.name}
        ending={lc.ending}
        error={lc.endError}
        onClose={onClose}
        onConfirm={confirmEnd}
      />
      <DeleteBingoDialog
        open={open === 'delete'}
        bingoName={bingo.name}
        deleting={lc.deleting}
        error={lc.deleteError}
        onClose={onClose}
        onConfirm={confirmDelete}
      />
      <CloneBingoDialog
        open={open === 'clone'}
        sourceBingoName={bingo.name}
        cloning={lc.cloning}
        error={lc.cloneError}
        onClose={onClose}
        onConfirm={confirmClone}
      />
    </>
  );
}
