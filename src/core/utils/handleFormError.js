import { applyServerErrors } from './applyServerErrors';
import { showToast } from './toast';

function extractFromObject(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return '';
  const direct =
    data.detail ||
    data.message ||
    data.msg ||
    data.error ||
    (Array.isArray(data.non_field_errors) ? data.non_field_errors.join(' ') : data.non_field_errors);
  if (typeof direct === 'string' && direct.trim()) return direct.trim();

  for (const val of Object.values(data)) {
    if (typeof val === 'string' && val.trim()) return val.trim();
    if (Array.isArray(val)) {
      const joined = val.filter((v) => typeof v === 'string' && v.trim()).join(' ');
      if (joined) return joined;
    }
  }
  return '';
}

/**
 * Extracts a human-readable error message from Django/DRF, fetch, or custom API errors.
 */
export function extractErrorMessage(err, fallback = 'Operation failed.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const data = err?.response?.data || err?.data || null;
  const fromData = extractFromObject(data);
  if (fromData) return fromData;

  const topLevel = err.detail || err.message || err.error;
  if (typeof topLevel === 'string' && topLevel.trim()) {
    const trimmed = topLevel.trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const fromParsed = extractFromObject(parsed);
        if (fromParsed) return fromParsed;
      } catch {
        // fall through to plain message
      }
    }
    return trimmed;
  }

  return fallback;
}

/**
 * Canonical single-line catch handler for React Hook Form submissions.
 *
 * 1. Maps field-level 400 validation errors to RHF inputs via `applyServerErrors`.
 * 2. Surfaces a toast for non-field / unmapped errors (or when `alwaysToast` is true).
 *
 * @param {any} err - Caught API error
 * @param {object|Function|null} [formOrSetError] - RHF `form` object or `form.setError` function
 * @param {string} [fallback='Operation failed.'] - Fallback toast message
 * @param {object} [options]
 * @param {boolean} [options.alwaysToast=false] - Show toast even when field errors were mapped
 * @param {boolean} [options.silent=false] - Suppress toast completely
 * @returns {{ mapped: boolean, message: string }}
 */
function parseJsonObject(str) {
  if (typeof str !== 'string') return null;
  const trimmed = str.trim();
  if (!trimmed.startsWith('{')) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function handleFormError(
  err,
  formOrSetError = null,
  fallback = 'Operation failed.',
  { alwaysToast = false, silent = false } = {}
) {
  const setError =
    typeof formOrSetError === 'function'
      ? formOrSetError
      : typeof formOrSetError?.setError === 'function'
      ? formOrSetError.setError
      : null;

  const mapped = setError ? applyServerErrors(err, setError) : false;
  const message = extractErrorMessage(err, fallback);

  const data = err?.response?.data || err?.data || parseJsonObject(err?.message) || null;
  const hasNonFieldError = Boolean(
    data &&
      typeof data === 'object' &&
      (data.non_field_errors || data.__all__ || data.detail || data.error)
  );

  if (!silent && (!mapped || alwaysToast || hasNonFieldError)) {
    showToast(message, 'danger');
  }

  return { mapped, message };
}

/**
 * Normalizes both DOM/synthetic events (`{ target: { value } }`) and raw scalar values.
 */
export function readEventValue(e) {
  if (e && typeof e === 'object' && 'target' in e) {
    const v = e.target?.value;
    return v === undefined || v === null ? '' : v;
  }
  return e === undefined || e === null ? '' : e;
}

export default handleFormError;
