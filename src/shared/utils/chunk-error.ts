const CHUNK_ERROR_PATTERNS = [
  /failed to fetch dynamically imported module/i, // Chrome, Edge
  /error loading dynamically imported module/i, // Firefox
  /importing a module script failed/i, // Safari
];

/**
 * Whether an error means a lazy chunk could not be downloaded, typically because a new version
 * was deployed and the old files are gone. `React.lazy` remembers the failure, so only a full
 * page reload can recover from it.
 */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : '';
  return CHUNK_ERROR_PATTERNS.some((pattern) => pattern.test(message));
}
