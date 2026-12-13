/** Only same-app paths are honored, so a crafted state can never redirect off-site. */
export function getRedirectPath(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const { from } = state;
    if (typeof from === 'object' && from !== null && 'pathname' in from) {
      const { pathname } = from;
      if (typeof pathname === 'string' && pathname.startsWith('/') && !pathname.startsWith('//')) {
        return pathname;
      }
    }
  }
  return '/';
}
