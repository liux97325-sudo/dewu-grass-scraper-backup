const MAX_LOGIN_FAILURES = 5;
const LOGIN_LOCK_MS = 30 * 60 * 1000;

interface LoginFailureState {
  failures: number;
  lockedUntil?: number;
}

interface LoginLock {
  locked: true;
  retryAfterSeconds: number;
  message: string;
}

interface LoginFailureWarning {
  locked: false;
  remainingAttempts: number;
}

const failuresByIp = new Map<string, LoginFailureState>();

function createLock(lockedUntil: number, now: number): LoginLock {
  const retryAfterSeconds = Math.max(1, Math.ceil((lockedUntil - now) / 1000));
  const retryAfterMinutes = Math.ceil(retryAfterSeconds / 60);
  return {
    locked: true,
    retryAfterSeconds,
    message: `登录失败次数过多，请在 ${retryAfterMinutes} 分钟后重试`,
  };
}

export function getLoginLock(ip: string, now = Date.now()): LoginLock | null {
  const state = failuresByIp.get(ip);
  if (!state?.lockedUntil) return null;

  if (state.lockedUntil <= now) {
    failuresByIp.delete(ip);
    return null;
  }

  return createLock(state.lockedUntil, now);
}

export function recordLoginFailure(
  ip: string,
  now = Date.now(),
): LoginLock | LoginFailureWarning {
  const activeLock = getLoginLock(ip, now);
  if (activeLock) return activeLock;

  const failures = (failuresByIp.get(ip)?.failures || 0) + 1;
  if (failures >= MAX_LOGIN_FAILURES) {
    const lockedUntil = now + LOGIN_LOCK_MS;
    failuresByIp.set(ip, { failures, lockedUntil });
    return createLock(lockedUntil, now);
  }

  failuresByIp.set(ip, { failures });
  return { locked: false, remainingAttempts: MAX_LOGIN_FAILURES - failures };
}

export function clearLoginFailures(ip: string): void {
  failuresByIp.delete(ip);
}
