/**
 * Central registry of role chip colors.
 *
 * To add a new role: add an entry to ROLE_CHIP_COLORS with a modifier
 * suffix (e.g. 'role-chip--manager') and define that class in
 * shared/styles/_table-page.scss. Unknown roles fall back to the
 * default (unstyled) mat-chip.
 */
export const ROLE_CHIP_COLORS: Record<string, string> = {
  SuperAdmin: 'role-chip--super-admin',
  Admin: 'role-chip--admin',
  User: 'role-chip--user',
};

/** Returns the chip modifier class for a role name, or '' for unknown roles. */
export function roleChipClass(roleName: string): string {
  return ROLE_CHIP_COLORS[roleName] ?? '';
}