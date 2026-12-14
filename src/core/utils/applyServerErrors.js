const IGNORED_TOP_LEVEL_KEYS = new Set([
  'status',
  'status_code',
  'message',
  'detail',
  'error',
  'success',
]);

/**
 * Recursively maps nested DRF / ERP 400 validation payloads (including
 * row-indexed array errors like `lines: [{}, { quantity: ['Must be > 0'] }]`
 * or `lines: { '0': { account: ['Required'] } }`) into React Hook Form field paths
 * (`lines.1.quantity`, `lines.0.account`).
 */
function applyNestedErrors(node, pathPrefix, setError, state) {
  if (node === null || node === undefined) return;

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (trimmed && pathPrefix) {
      setError(pathPrefix, { type: 'server', message: trimmed });
      state.count += 1;
    }
    return;
  }

  if (Array.isArray(node)) {
    if (node.length === 0) return;

    const allPrimitives = node.every(
      (item) =>
        typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean'
    );

    if (allPrimitives) {
      const msg = node
        .map((item) => String(item).trim())
        .filter(Boolean)
        .join(' ');
      if (msg && pathPrefix) {
        setError(pathPrefix, { type: 'server', message: msg });
        state.count += 1;
      }
      return;
    }

    // Row-indexed array of per-row error objects (DRF ListSerializer errors)
    node.forEach((rowErr, idx) => {
      if (!rowErr) return;
      const nextPath = pathPrefix ? `${pathPrefix}.${idx}` : String(idx);
      applyNestedErrors(rowErr, nextPath, setError, state);
    });
    return;
  }

  if (typeof node === 'object') {
    Object.entries(node).forEach(([key, value]) => {
      if (!pathPrefix && IGNORED_TOP_LEVEL_KEYS.has(key)) {
        return;
      }

      if (key === 'non_field_errors' || key === '__all__') {
        const targetPath = pathPrefix ? `${pathPrefix}.root` : 'root';
        applyNestedErrors(value, targetPath, setError, state);
        return;
      }

      const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
      applyNestedErrors(value, nextPath, setError, state);
    });
  }
}

/**
 * Translates backend API error payloads (e.g. 400 Bad Request dictionaries,
 * including row-indexed `lines.0.quantity` errors) into React Hook Form errors via `setError`.
 *
 * @param {any} error - Caught error object from API
 * @param {Function} setError - React Hook Form setError function
 * @returns {boolean} True if any field-specific errors were applied, false otherwise
 */
function parseJsonMessage(message) {
  if (typeof message !== 'string') return null;
  const trimmed = message.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function applyServerErrors(error, setError) {
  if (!error || typeof setError !== 'function') return false;

  const payload =
    error.data ||
    error.response?.data ||
    error.errors ||
    (typeof error.message === 'object' ? error.message : parseJsonMessage(error.message)) ||
    error;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return false;
  }

  const state = { count: 0 };
  applyNestedErrors(payload, '', setError, state);
  return state.count > 0;
}

export default applyServerErrors;
