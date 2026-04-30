/**
 * Standard utility for extracting IDs from items
 */
export const getItemId = (item) => item?.pk || item?.id

export const getRecordId = (item) => item?.id || item?.pk

export const getCreatedRecordId = (payload) => payload?.id || payload?.pk

/**
 * Transforms an array of objects into standard Select options
 * @param {Array} arr - The source array
 * @param {Function} valFn - Function to extract the value
 * @param {Function} labelFn - Function to extract the label
 */
export const toOpt = (arr, valFn, labelFn) =>
  arr.map((item) => ({
    value: String(valFn(item)),
    label: String(labelFn(item)),
  }))
