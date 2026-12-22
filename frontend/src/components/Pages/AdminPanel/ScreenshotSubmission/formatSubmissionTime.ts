// `timeZoneName: 'short'` appends an explicit zone abbreviation (e.g. "EST",
// "GMT+1"). The admin team spans several timezones, so a bare local time is
// ambiguous. Intl.DateTimeFormat rejects `timeZoneName` combined with
// `dateStyle`/`timeStyle`, so this spells out the individual components.
export function formatSubmissionTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}
