import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import {
  fetchExistingBingo,
  sendBingoUpdate,
  sendNewBingo,
  UNREACHABLE_MESSAGE,
  type BingoConfig,
  type ExistingBingoOutcome,
} from './bingoDetailsApi';
import {
  newBingoPayload,
  updatePayload,
  EMPTY_FORM,
  formFromConfig,
  hasFormData,
  isFormValid,
  useFormFields,
  type FormFields,
  type FormValues,
} from './bingoForm';

export type { BingoConfig } from './bingoDetailsApi';

// Identity of the loaded bingo (active|draft only). Consumed by
// useBingoLifecycle for End Early/Delete/Clone, which need the real id and
// status this form's fields alone don't carry.
interface BingoIdentity {
  isBingo: boolean;
  bingoId: string | null;
  bingoStatus: string | undefined;
}

const NO_BINGO: BingoIdentity = { isBingo: false, bingoId: null, bingoStatus: undefined };

function identityFrom(data: BingoConfig): BingoIdentity {
  return { isBingo: true, bingoId: data.id ?? null, bingoStatus: data.status };
}

interface ExistingBingoLoad {
  // True when the gating GET (existing bingo lookup) 401/403'd — the page
  // must show a permission-denied state instead of an empty "no bingo yet"
  // form (bug-report investigation, prod incident: this was previously
  // indistinguishable from "no active bingo exists").
  permissionDenied: boolean;
  loadError: string | null;
  existingBingo: () => Promise<BingoConfig | null>;
  loadExistingBingo: () => Promise<void>;
  /** Loads the bingo a create just made. Resolves to the form as the server saved it. */
  loadCreatedBingo: (sent: FormValues) => Promise<FormValues>;
}

interface LoadStatus extends Pick<ExistingBingoLoad, 'permissionDenied' | 'loadError'> {
  /** Records whether a lookup worked and unwraps the bingo it found, if any. */
  applyOutcome: (outcome: ExistingBingoOutcome) => BingoConfig | null;
}

function useLoadStatus(): LoadStatus {
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const applyOutcome = useCallback((outcome: ExistingBingoOutcome): BingoConfig | null => {
    switch (outcome.kind) {
      case 'denied':
        setPermissionDenied(true);
        return null;
      case 'failed':
        setLoadError(outcome.message);
        return null;
      case 'not-found':
        return null;
      case 'loaded':
        setPermissionDenied(false);
        setLoadError(null);
        return outcome.bingo;
    }
  }, []);

  return { permissionDenied, loadError, applyOutcome };
}

function useExistingBingo(
  setForm: Dispatch<SetStateAction<FormValues>>,
  setIdentity: Dispatch<SetStateAction<BingoIdentity>>,
): ExistingBingoLoad {
  const { permissionDenied, loadError, applyOutcome } = useLoadStatus();

  // Shared by the mount-time load and refetchBingo (called after an
  // End Early/Delete/Clone lifecycle action so this form's state — including
  // the id/status a fresh useBingoLifecycle mirrors — reflects the result
  // without a full page reload). When nothing exists any more (after a
  // Delete), every field is reset, not just the identity: otherwise the
  // deleted bingo's name/dates/board size stay on screen next to an "Add
  // Bingo Details" button.
  const populate = useCallback(
    (data: BingoConfig | null, sent?: FormValues): FormValues => {
      const loaded = data ? formFromConfig(data) : { ...EMPTY_FORM };
      setIdentity(data ? identityFrom(data) : NO_BINGO);
      // After a create, `sent` is the form that was submitted. If the form has
      // changed since, the admin typed during the save, and that must survive.
      setForm((current) => (sent && current !== sent ? current : loaded));
      return loaded;
    },
    [setForm, setIdentity],
  );

  const existingBingo = useCallback(
    async () => applyOutcome(await fetchExistingBingo()),
    [applyOutcome],
  );

  const loadExistingBingo = useCallback(async () => {
    populate(await existingBingo());
  }, [populate, existingBingo]);

  const loadCreatedBingo = useCallback(
    async (sent: FormValues) => populate(await existingBingo(), sent),
    [populate, existingBingo],
  );

  // On mount: check for existing bingo and pre-populate form
  useEffect(() => {
    void fetchExistingBingo().then((outcome) => {
      populate(applyOutcome(outcome));
    });
  }, [applyOutcome, populate]);

  return { permissionDenied, loadError, existingBingo, loadExistingBingo, loadCreatedBingo };
}

const errorText = (cause: unknown): string =>
  cause instanceof Error ? cause.message : UNREACHABLE_MESSAGE;

interface SubmitState {
  submitError: string | null;
  handleSubmit: () => Promise<void>;
}

function useBingoSubmit({
  form,
  isBingo,
  load,
  onSaved,
}: {
  form: FormValues;
  isBingo: boolean;
  load: ExistingBingoLoad;
  /** Gets the form as it now stands on the server. */
  onSaved: (saved: FormValues) => void;
}): SubmitState {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const report = (message: string): false => {
    setSubmitError(message);
    console.error('Bingo details request failed:', message);
    return false;
  };

  const planBingo = async (): Promise<boolean> => {
    try {
      await sendNewBingo(newBingoPayload(form));
      return true;
    } catch (error) {
      return report(errorText(error));
    }
  };

  const modifyBingo = async (): Promise<boolean> => {
    try {
      const current = await load.existingBingo();
      if (!current?.id) {
        return report(
          load.permissionDenied
            ? "You don't have permission to modify bingo details."
            : 'No active bingo found to modify.',
        );
      }
      await sendBingoUpdate(current.id, updatePayload(form));
      return true;
    } catch (error) {
      return report(errorText(error));
    }
  };

  const handleSubmit = async (): Promise<void> => {
    setSubmitError(null);
    const success = isBingo ? await modifyBingo() : await planBingo();
    if (!success) return;
    onSaved(isBingo ? form : await load.loadCreatedBingo(form));
  };

  return { submitError, handleSubmit };
}

export interface BingoDetailsState
  extends Omit<FormFields, 'form' | 'setForm'>, FormValues, BingoIdentity, SubmitState {
  refetchBingo: () => Promise<void>;
  submitted: boolean;
  permissionDenied: boolean;
  loadError: string | null;
  isFormValid: boolean;
  hasFormData: boolean;
}

export function useBingoDetails(): BingoDetailsState {
  // Every edit, Clear and reload makes a new form object, so the saved banner
  // shows only while the form on screen is the one that was saved. That also
  // covers an edit made while the save was still running.
  const [savedForm, setSavedForm] = useState<FormValues | null>(null);
  const { form, setForm, ...fields } = useFormFields();
  const [identity, setIdentity] = useState<BingoIdentity>(NO_BINGO);
  const load = useExistingBingo(setForm, setIdentity);
  const submit = useBingoSubmit({
    form,
    isBingo: identity.isBingo,
    load,
    onSaved: setSavedForm,
  });

  return {
    ...form,
    ...fields,
    ...identity,
    ...submit,
    // A new attempt supersedes the last result; otherwise a failed save shows
    // under the previous save's success banner.
    handleSubmit: async () => {
      setSavedForm(null);
      await submit.handleSubmit();
    },
    refetchBingo: load.loadExistingBingo,
    submitted: savedForm === form,
    permissionDenied: load.permissionDenied,
    loadError: load.loadError,
    isFormValid: isFormValid(form),
    hasFormData: hasFormData(form),
  };
}
