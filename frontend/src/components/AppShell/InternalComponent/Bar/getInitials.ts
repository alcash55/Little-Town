export function getInitials(nickname?: string | null, username?: string): string {
  const source = nickname?.trim() || username?.trim() || '?';
  const [first = '', second = ''] = source.split(/\s+/);
  if (second) {
    return (first.slice(0, 1) + second.slice(0, 1)).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
