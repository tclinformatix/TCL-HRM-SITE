/**
 * `fetch` with a hard deadline.
 *
 * A bare `fetch` has no timeout. A backend that accepts the TCP connection but never
 * answers — a Django dev server in the middle of an autoreload, say — leaves the promise
 * pending indefinitely, and any `loading` flag waiting on it stays true forever. That is
 * one of the ways `/dashboards/analytics` used to spin with no way out.
 *
 * On timeout this rejects with a `TimeoutError`, the same shape `AbortSignal.timeout`
 * produces, so callers can tell "the server said no" from "we never heard back".
 */
export const DEFAULT_TIMEOUT_MS = 15000;

export const isTimeoutError = (error) =>
    error?.name === 'TimeoutError' || error?.name === 'AbortError';

export const fetchWithTimeout = (url, options = {}) => {
    const { timeout = DEFAULT_TIMEOUT_MS, signal, ...rest } = options;

    // AbortSignal.timeout is unavailable on older Safari/WebView; fall back to a plain
    // controller so this never becomes the reason a request fails to fire.
    if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });
        return fetch(url, { ...rest, signal: controller.signal }).finally(() => clearTimeout(timer));
    }

    const timeoutSignal = AbortSignal.timeout(timeout);

    // Compose with a caller-supplied signal when there is one, so cleanup still cancels.
    const composed =
        signal && typeof AbortSignal.any === 'function'
            ? AbortSignal.any([signal, timeoutSignal])
            : timeoutSignal;

    return fetch(url, { ...rest, signal: composed });
};

export default fetchWithTimeout;
