export const normalizeQueryValue = (value) => (value && value !== 'undefined' && value !== 'null' ? value : '')
export const isValidId = (value) => value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null'
