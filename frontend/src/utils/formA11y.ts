/** Joins the ids that describe a field. Returns undefined when there are none, so the attribute is omitted. */
export function describedBy(...ids: Array<string | false | null | undefined>): string | undefined {
  const joined = ids.filter(Boolean).join(' ');
  return joined || undefined;
}

/**
 * Props for a submit button that is busy. A natively disabled button that holds
 * focus drops it to the page, so keyboard and screen reader users lose their
 * place. aria-disabled plus MUI's disabled class keeps the look and the focus;
 * the form's own submit handler must ignore submits while busy.
 */
export function busyButtonProps(busy: boolean): { 'aria-disabled'?: true; className?: string } {
  return busy ? { 'aria-disabled': true, className: 'Mui-disabled' } : {};
}
