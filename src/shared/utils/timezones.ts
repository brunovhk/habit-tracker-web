import { isValidTimezone } from '@/features/auth/schemas/auth.schemas';

/** The browser's timezone when it is a valid IANA name, otherwise UTC. */
export function detectTimezone(): string {
  const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isValidTimezone(detected) ? detected : 'UTC';
}

/** Every IANA timezone the runtime knows, always including UTC. */
export function listTimezones(): string[] {
  const supported = Intl.supportedValuesOf('timeZone');
  return supported.includes('UTC') ? supported : ['UTC', ...supported];
}
