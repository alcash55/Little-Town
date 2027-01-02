import type { FormEvent, ReactElement } from 'react';
import { Alert, Box, Step, StepButton, Stepper, Typography } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { useBingoDetails } from './useBingoDetails';
import { BingoLifecycle } from './BingoLifecycle';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import {
  areDatesValid,
  areTeamsValid,
  LAST_STEP,
  needsFutureStart,
  STEP_LABELS,
  useBingoWizard,
  type Wizard,
  type WizardFields,
} from './bingoWizard';
import { WizardFooter } from './WizardFooter';
import { WizardStepBody } from './WizardStepBody';
import type { BingoDetailsState } from './useBingoDetails';

function StepNav({ step, advance }: Pick<Wizard, 'step' | 'advance'>): ReactElement {
  return (
    <Stepper
      nonLinear
      activeStep={step}
      orientation="vertical"
      sx={{
        '& .MuiStepLabel-label': { fontSize: 13 },
        '& .MuiStepConnector-line': { borderColor: 'divider' },
      }}
    >
      {STEP_LABELS.map((label, index) => (
        <Step key={label}>
          <StepButton onClick={() => advance(index)}>{label}</StepButton>
        </Step>
      ))}
    </Stepper>
  );
}

function wizardFields(details: BingoDetailsState): WizardFields {
  const { bingoName, startDate, endDate, numberOfTeams, teamNames } = details;
  return {
    bingoName,
    startDate,
    endDate,
    numberOfTeams,
    teamNames,
    needsFutureStart: needsFutureStart(details.isBingo, details.bingoStatus),
  };
}

function WizardForm({
  details,
  wizard,
}: {
  details: BingoDetailsState;
  wizard: Wizard;
}): ReactElement {
  const { step, stepError, saving, advance, save, reset } = wizard;
  const fields = wizardFields(details);
  const submitBlocked =
    step === LAST_STEP &&
    (!details.isFormValid || !areTeamsValid(fields) || !areDatesValid(fields));

  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    if (step < LAST_STEP) advance(step + 1);
    else void save();
  };

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      sx={{ minWidth: 0, borderTop: 1, borderColor: 'divider', pt: 3 }}
    >
      {stepError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {stepError}
        </Alert>
      )}
      <Typography variant="overline" color="text.secondary">
        Step {step + 1} of 3
      </Typography>
      <WizardStepBody step={step} details={details} onEdit={() => advance(0)} />
      <WizardFooter
        step={step}
        saving={saving}
        isBingo={details.isBingo}
        canClear={details.hasFormData}
        submitBlocked={submitBlocked}
        onClear={() => {
          details.clearBingo();
          reset();
        }}
        onBack={() => advance(step - 1)}
      />
    </Box>
  );
}

export function BingoDetails(): ReactElement {
  const details = useBingoDetails();
  const wizard = useBingoWizard({
    fields: wizardFields(details),
    isFormValid: details.isFormValid,
    handleSubmit: details.handleSubmit,
  });
  const { bingoId, bingoName, bingoStatus } = details;

  return (
    <PageLayout
      title="Set up your bingo"
      maxWidth={900}
      showExistingWarning={details.isBingo}
      submitted={details.submitted}
      successMessage="Bingo details saved."
      warningMessage="You are editing an existing event. Saving replaces its current details."
      permissionDenied={details.permissionDenied}
      error={details.submitError ?? details.loadError}
    >
      <Typography color="text.secondary">
        Event details, board format, and team names. Review everything before saving.
      </Typography>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '190px minmax(0, 680px)' },
            gap: 4,
            alignItems: 'start',
          }}
        >
          <StepNav step={wizard.step} advance={wizard.advance} />
          <WizardForm details={details} wizard={wizard} />
        </Box>
        <Box sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: 'divider', maxWidth: 900 }}>
          <BingoLifecycle
            source={bingoId ? { id: bingoId, name: bingoName, status: bingoStatus } : null}
            onChanged={details.refetchBingo}
          />
        </Box>
      </LocalizationProvider>
    </PageLayout>
  );
}
export default BingoDetails;
