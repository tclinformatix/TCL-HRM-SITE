import { applyServerErrors } from './applyServerErrors';
import { showToast } from './toast';

/**
 * Extracts a human-readable error message from Django/DRF, fetch, or custom API errors.
 */
export function extractErrorMessage(err, fallback = 'Operation failed.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const data = err?.response?.data || err?.data || null;
  if (data && typeof data === 'object') {
    const direct =
      data.detail ||
      data.message ||
      data.msg ||
      data.error ||
      (Array.isArray(data.non_field_errors) ? data.non_field_errors.join(' ') : data.non_field_errors);
    if (typeof direct === 'string' && direct.trim()) return direct.trim();
  }

  const topLevel = err.detail || err.message || err.error;
  if (typeof topLevel === 'string' && topLevel.trim()) return topLevel.trim();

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

  const data = err?.response?.data || err?.data || null;
  const hasNonFieldError = Boolean(
    data &&
      typeof data === 'object' &&
      (data.non_field_errors || data.detail || data.error)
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
