export const normalizeQueryValue = (value) => (value && value !== 'undefined' && value !== 'null' ? value : '')
export const isValidId = (value) => value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null'

export const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}
