/**
 * Utility to dynamically build the applied filters array for FilterContainer.
 * 
 * @param {Array<Object>} configs - Array of filter configurations
 * @param {string} configs[].key - The unique filter key (e.g. 'location_id')
 * @param {string} configs[].label - The display label (e.g. 'Location')
 * @param {any} configs[].value - The currently selected filter value
 * @param {Array<Object>} configs[].options - The mapped array of { value, label } options
 * @param {any} [configs[].fallback] - Optional fallback value if label is not found in options
 * @returns {Array<Object>} Array of applied filter objects { key, label, value }
 */
export const buildAppliedFilters = (configs = []) => {
    const filters = [];

    configs.forEach(({ key, label, value, options = [], fallback = '' }) => {
        if (value !== undefined && value !== null && value !== '') {
            const optLabel = options.find((item) => String(item.value) === String(value))?.label;
            if (optLabel || fallback) {
                filters.push({
                    key,
                    label,
                    value: optLabel || String(fallback),
                });
            }
        }
    });

    return filters;
};
