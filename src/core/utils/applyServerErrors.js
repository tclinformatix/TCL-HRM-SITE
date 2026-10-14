/**
 * Helper to translate backend API error payloads (e.g. 400 Bad Request dictionaries)
 * into React Hook Form errors via setError.
 *
 * @param {any} error - Caught error object from API
 * @param {Function} setError - React Hook Form setError function
 * @returns {boolean} True if any field-specific errors were applied, false otherwise
 */
export function applyServerErrors(error, setError) {
  if (!error || typeof setError !== 'function') return false;

  // Extract candidate error dictionary from various standard shapes
  const payload =
    error.data ||
    error.response?.data ||
    error.errors ||
    (typeof error.message === 'object' ? error.message : null) ||
    error;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return false;
  }

  let appliedCount = 0;

  Object.entries(payload).forEach(([key, messages]) => {
    // Ignore top-level generic flags or status codes
    if (key === 'status' || key === 'status_code' || key === 'message' || key === 'detail') {
      return;
    }

    let messageStr = '';
    if (Array.isArray(messages)) {
      messageStr = messages.map(String).join(' ');
    } else if (typeof messages === 'string') {
      messageStr = messages;
    } else if (messages && typeof messages === 'object') {
      messageStr = Object.values(messages).flat().map(String).join(' ');
    }

    if (messageStr) {
      setError(key, {
        type: 'server',
        message: messageStr,
      });
      appliedCount += 1;
    }
  });

  return appliedCount > 0;
}

export default applyServerErrors;
