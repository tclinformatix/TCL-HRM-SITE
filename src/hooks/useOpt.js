import { useMemo } from 'react'

/**
 * Converts an array into select-compatible { value, label } options, memoized.
 *
 * @param {Array}           arr      - Source array (e.g. companies, categories).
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
 */
const useOpt = (arr, valueKey, labelKey) =>
  useMemo(() => {
    if (!Array.isArray(arr)) return []
    const getVal   = typeof valueKey === 'function' ? valueKey : (item) => item?.[valueKey]
    const getLabel = typeof labelKey === 'function' ? labelKey : (item) => item?.[labelKey]
    return arr
      .map((item) => ({
        value: String(getVal(item) ?? ''),
        label: String(getLabel(item) ?? ''),
      }))
      .filter((opt, index, self) => {
        // Ensure non-empty and unique values to avoid React key warnings
        return opt.value !== '' && self.findIndex((o) => o.value === opt.value) === index
      })
  }, [arr, valueKey, labelKey]) // eslint-disable-line react-hooks/exhaustive-deps

export default useOpt
