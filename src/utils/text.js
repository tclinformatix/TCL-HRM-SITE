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

/**
 * Converts null, undefined, or empty values to a dash, otherwise returns string representation.
 */
export const toText = (value) => {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

/**
 * Standardizes status strings to title-cased labels (e.g. APPROVED_BY_ADMIN -> Approved By Admin).
 */
export const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

/**
 * Safely formats dates to DD/MM/YYYY with fallback to a dash or the raw string if parsing fails.
 */
export const formatDate = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleDateString('en-GB')
}

/**
 * Intelligently pluralizes an English noun adhering to common grammar rules.
 * e.g., "Status" -> "Statuses", "Category" -> "Categories", "Branch" -> "Branches", "Tax" -> "Taxes".
 *
 * @param {string} word - Singular noun to pluralize
 * @returns {string} - Pluralized noun
 */
export const pluralize = (word = '') => {
  if (!word) return ''
  const trimmed = String(word).trim()
  const lower = trimmed.toLowerCase()

  if (lower === 'status' || lower.endsWith('status')) {
    return `${trimmed}es`
  }
  if (
    lower.endsWith('ch') ||
    lower.endsWith('sh') ||
    lower.endsWith('ss') ||
    lower.endsWith('x') ||
    lower.endsWith('z')
  ) {
    return `${trimmed}es`
  }
  if (lower.endsWith('y') && !/[aeiou]y$/.test(lower)) {
    return `${trimmed.slice(0, -1)}ies`
  }
  if (lower.endsWith('s')) {
    return trimmed
  }
  return `${trimmed}s`
}

