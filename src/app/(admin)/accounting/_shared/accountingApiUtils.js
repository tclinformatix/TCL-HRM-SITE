/**
 * Shared PR 6A Accounting API & Normalization Utilities
 *
 * Centralizes MetadataBuilder paginated payload unwrapping and unconfigured
 * sentinel filtering (`id === "-1"`) across Accounting Masters & Banking modules.
 */

export const UNCONFIGURED_PLACEHOLDER_ID = '-1';

/**
 * Unwraps either a direct array or a MetadataBuilder DRF paginated `{ count, next, previous, results }` wrapper.
 * @param {any} val
 * @returns {Array}
 */
export function unwrapUtilsList(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === 'object') {
    if (Array.isArray(val.results)) return val.results;
    if (Array.isArray(val.data)) return val.data;
    if (val.data && Array.isArray(val.data.results)) return val.data.results;
  }
  return [];
}

/**
 * Detects backend MetadataBuilder sentinel `{ id: "-1" }` emitted when a company has no COA/accounts yet.
 * @param {any} val
 * @returns {boolean}
 */
export function hasUnconfiguredPlaceholder(val) {
  const list = unwrapUtilsList(val);
  return list.some((item) => item && String(item.id) === UNCONFIGURED_PLACEHOLDER_ID);
}

/**
 * Removes backend `{ id: "-1" }` placeholder items from normalized lookup arrays.
 * @param {any} val
 * @returns {Array}
 */
export function filterRealRecords(val) {
  return unwrapUtilsList(val).filter(
    (item) => item && String(item.id) !== UNCONFIGURED_PLACEHOLDER_ID
  );
}

/**
 * Extracts primitive string value from either a synthetic DOM change event or a direct option value.
 * @param {any} eventOrValue
 * @returns {string}
 */
export function readDropdownVal(eventOrValue) {
  const raw =
    eventOrValue && typeof eventOrValue === 'object' && 'target' in eventOrValue
      ? eventOrValue.target?.value
      : eventOrValue;
  return raw === undefined || raw === null ? '' : String(raw);
}

/**
 * Triggers a browser file download from an authenticated Blob response.
 * @param {Blob} blob
 * @param {string} filename
 */
export function triggerBlobDownload(blob, filename) {
  if (typeof window === 'undefined' || !blob) return;
  const href = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(href);
}

/**
 * Opens a PDF Blob in a new browser tab and requests printing when loaded.
 * @param {Blob} blob
 */
export function openPdfBlobPreview(blob) {
  if (typeof window === 'undefined' || !blob) return;
  const url = window.URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (win) {
    win.addEventListener('load', () => {
      try {
        win.focus();
        win.print();
      } catch {
        // Cross-origin or blocked print dialog ignored cleanly
      }
    });
  }
  setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
}

