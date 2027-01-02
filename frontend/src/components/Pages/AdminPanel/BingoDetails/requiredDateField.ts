interface DateFieldSlotProps {
  textField: { required: true; fullWidth: true; error?: true; helperText?: string };
}

/**
 * Text field props for a required date picker. `error` is left out when there
 * is no message, because passing false hides the picker's own validation.
 */
export function requiredDateField(message?: string): DateFieldSlotProps {
  return {
    textField: {
      required: true,
      fullWidth: true,
      ...(message && { error: true, helperText: message }),
    },
  };
}
