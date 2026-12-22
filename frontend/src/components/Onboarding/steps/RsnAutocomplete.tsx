import { useState } from 'react';
import { Autocomplete } from '@mui/material';
import type { AutocompleteInputChangeReason } from '@mui/material';
import { RsnTextField } from './RsnTextField';
import type { RsnValidationStatus } from '../useRsnConfirmation';

interface RsnAutocompleteProps {
  suggestions: string[];
  selected: string | null;
  status: RsnValidationStatus;
  onEdit: (value: string | null) => void;
  onFind: (name: string | null) => void;
}

type InputChangeArgs = [React.SyntheticEvent, string, AutocompleteInputChangeReason];

export function RsnAutocomplete({
  suggestions,
  selected,
  status,
  onEdit,
  onFind,
}: RsnAutocompleteProps): React.JSX.Element {
  const [highlighted, setHighlighted] = useState<string | null>(null);

  const handleInputChange = (...[, value, reason]: InputChangeArgs) => {
    if (reason !== 'input' && reason !== 'clear') return;
    setHighlighted(null);
    onEdit(value);
  };

  return (
    <Autocomplete
      freeSolo
      disabled={status === 'validating'}
      clearOnBlur={false}
      options={suggestions}
      value={selected}
      inputValue={selected ?? ''}
      onInputChange={handleInputChange}
      onChange={(_event, value) => {
        setHighlighted(null);
        onEdit(value);
      }}
      onHighlightChange={(_event, option) => setHighlighted(option)}
      onKeyDown={(event) => {
        if (event.key !== 'Enter') return;
        event.defaultMuiPrevented = true;
        event.preventDefault();
        onFind(highlighted ?? selected);
      }}
      renderInput={(params) => <RsnTextField params={params} status={status} />}
    />
  );
}
