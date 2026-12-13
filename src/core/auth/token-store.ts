/**
 * The access token lives in memory only. The refresh token is an HttpOnly
 * cookie the browser manages, so JavaScript never sees it.
 */
let accessToken: string | null = null;

type Listener = () => void;
const sessionExpiredListeners = new Set<Listener>();

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}

/** Subscribes to forced sign-outs (a refresh that failed). Returns an unsubscribe function. */
export function onSessionExpired(listener: Listener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

export function emitSessionExpired(): void {
  sessionExpiredListeners.forEach((listener) => {
    listener();
  });
}
