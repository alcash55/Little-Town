import { describe, expect, it, vi } from 'vitest';

// UserMenu lazy-loads ImpersonationControl because it drags in Autocomplete,
// Select and Popper for an admin-only button. A static re-export from the
// barrel the shell imports defeats that split and ships them to every visitor.
vi.mock('./ImpersonationControl', () => {
  throw new Error('ImpersonationControl was imported statically by the shell barrel');
});

describe('Impersonation barrel', () => {
  it('loads without evaluating the admin-only ImpersonationControl', async () => {
    await expect(import('./index')).resolves.toBeDefined();
  });
});
