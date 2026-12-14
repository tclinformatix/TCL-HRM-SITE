/**
 * Scoped query parameter injector for legacy zero-argument HistoryViewModal fetchers.
 * Replaces unsafe runtime reassignment of global `window.fetch` with a reference-safe scope stack.
 */

const activeScopes = [];
let nextScopeId = 1;

export function pushHistoryQueryParams(params = {}) {
  const id = nextScopeId++;
  activeScopes.push({ id, params });
  return id;
}

export function popHistoryQueryParams(id) {
  const idx = activeScopes.findIndex((entry) => entry.id === id);
  if (idx !== -1) {
    activeScopes.splice(idx, 1);
  }
}

export async function runWithHistoryParams(params, fn) {
  const scopeId = pushHistoryQueryParams(params);
  try {
    return await fn();
  } finally {
    popHistoryQueryParams(scopeId);
  }
}

export function applyActiveHistoryQueryParams(urlStr, method = 'GET') {
  if (activeScopes.length === 0 || !urlStr) return urlStr;
  if (String(method || 'GET').toUpperCase() !== 'GET') return urlStr;

  const lower = String(urlStr).toLowerCase();
  if (!lower.includes('history') && !lower.includes('audit')) return urlStr;

  const active = activeScopes[activeScopes.length - 1];
  const params = active?.params;
  if (!params || typeof params !== 'object') return urlStr;

  try {
    const baseOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
    const isRelative = !/^https?:\/\//i.test(String(urlStr));
    const urlObj = new URL(String(urlStr), baseOrigin);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        urlObj.searchParams.set(key, String(value));
      }
    });

    return isRelative ? `${urlObj.pathname}${urlObj.search}${urlObj.hash}` : urlObj.toString();
  } catch {
    return urlStr;
  }
}
