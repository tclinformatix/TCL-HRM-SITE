/**
 * Truncates a string to a specified length and adds an ellipsis if needed.
 * @param {string|number} value - The value to truncate
 * @param {number} len - The maximum length before truncation
 * @returns {string} - The truncated string
 */
export const truncateText = (value, len = 20) => {
  if (value === null || value === undefined || value === '') return '—'
  const str = String(value)
  return str.length > len ? str.substring(0, len) + '...' : str
}
