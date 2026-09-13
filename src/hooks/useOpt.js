import { useMemo } from 'react'

/**
 * Converts arrays or plain object maps into select-compatible { value, label } options, memoized.
 *
 * @param {Array|Object}    source   - Source array (e.g. companies, categories) or map (e.g. { key: label }).
 * @param {string|Function} valueKey - Field name for the option value, or a function (item) => value.
 * @param {string|Function} labelKey - Field name for the option label, or a function (item) => label.
 * @returns {{ value: string, label: string }[]}
 *
 * @example
 * // String keys  (most common)
 * const companyOptions  = useOpt(companies,  'id',           'company_name')
 * const categoryOptions = useOpt(categories, 'id',           'name')
 * const projectOptions  = useOpt(projects,   'project_code', 'project_name')
 *
 * // Function keys  (when the logic is non-trivial)
 * const employeeOptions = useOpt(employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)
 *
 * // Plain object maps
 * const meterTypeOptions = useOpt(meterTypeOptionsMap)
 */
const useOpt = (source, valueKey, labelKey) =>
  useMemo(() => {
    const sourceList = Array.isArray(source) ? source : source && typeof source === 'object' ? Object.entries(source) : []

    if (!sourceList.length) return []

    const isMapSource = !Array.isArray(source) && source && typeof source === 'object'
    const getVal =
      isMapSource && valueKey === undefined && labelKey === undefined
        ? (entry) => entry?.[0]
        : typeof valueKey === 'function'
          ? valueKey
          : typeof valueKey === 'string' && valueKey.includes('{')
            ? (item) => valueKey.replace(/\{([^}]+)\}/g, (_, key) => item?.[key] ?? '')
            : valueKey === undefined
              ? (item) => (item && typeof item === 'object' ? (Array.isArray(item) ? item[0] : item) : item)
              : (item) => (item && typeof item === 'object' ? item?.[valueKey] : item)
    const getLabel =
      isMapSource && valueKey === undefined && labelKey === undefined
        ? (entry) => entry?.[1]
        : typeof labelKey === 'function'
          ? labelKey
          : typeof labelKey === 'string' && labelKey.includes('{')
            ? (item) => labelKey.replace(/\{([^}]+)\}/g, (_, key) => item?.[key] ?? '').trim().replace(/\s*\(\s*\)$/, '')
            : labelKey === undefined
              ? (item) => (item && typeof item === 'object' ? (Array.isArray(item) ? item[1] : item) : String(item).replace(/_/g, ' '))
              : (item) => (item && typeof item === 'object' ? item?.[labelKey] : String(item).replace(/_/g, ' '))

    return sourceList
      .map((item) => {
        const base = typeof item === 'object' && item !== null ? item : {};
        return {
          ...base,
          value: String(getVal(item) ?? ''),
          label: String(getLabel(item) ?? ''),
        };
      })
      .filter((opt, index, self) => opt.value !== '' && self.findIndex((o) => o.value === opt.value) === index)
  }, [source, valueKey, labelKey]) // eslint-disable-line react-hooks/exhaustive-deps

export default useOpt