/**
 * Global Dropdown Configuration Schemas for useDependencyDropdowns and UniversalSearchableDropdown.
 * 
 * Provides unified, enterprise-standard field definitions (API keys, response keys, query param keys,
 * search params, pagination params, labels, and option formatters) across modules.
 */

export const EMPLOYEE_DROPDOWN_CONFIG = {
    apiKey: 'employee',
    responseKey: 'employees',
    queryParamKey: 'employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    label: 'Employee',
    valueKey: 'employee_id',
    labelKey: (emp) =>
        [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') +
        (emp.employee_id ? ` (${emp.employee_id})` : '') +
        (emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''),
};

export const DESIGNATION_DROPDOWN_CONFIG = {
    apiKey: 'designation',
    responseKey: 'designations',
    queryParamKey: 'final_designation',
    searchParam: 'designation_search',
    pageParam: 'designations_page',
    label: 'Designation',
    valueKey: 'id',
    labelKey: (d) => d.title + (d.designation_code ? ` (${d.designation_code})` : ''),
};

export const SALARY_STRUCTURE_DROPDOWN_CONFIG = {
    apiKey: 'salary_structure',
    responseKey: 'salary_structure',
    queryParamKey: 'final_salary_structure',
    searchParam: 'salary_structure_search',
    pageParam: 'salary_structure_page',
    label: 'Salary Structure',
    valueKey: 'id',
    labelKey: (s) =>
        s.structure_name +
        (s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : '') +
        (s.hourly_rate ? ` (Hourly: ৳${Number(s.hourly_rate).toLocaleString()})` : ''),
};

export const LOCATION_DROPDOWN_CONFIG = {
    apiKey: 'location',
    responseKey: 'locations',
    queryParamKey: 'location_id',
    filterParamKey: 'location_id',
    searchParam: 'location_search',
    pageParam: 'locations_page',
    label: 'Working Location',
    valueKey: 'id',
    labelKey: (l) => l.name + (l.location_code ? ` (${l.location_code})` : ''),
};

export const DEPARTMENT_DROPDOWN_CONFIG = {
    apiKey: 'department',
    responseKey: 'departments',
    queryParamKey: 'department_id',
    optionalDependsOn: 'location',
    searchParam: 'department_search',
    pageParam: 'departments_page',
    label: 'Department',
    valueKey: 'id',
    labelKey: (d) => d.name + (d.location__name ? ` • ${d.location__name}` : ''),
};

export const STATUS_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'status',
    label: 'Status',
    isStatic: true,
};

/**
 * Helper to build custom or overridden field configuration from base defaults.
 * 
 * @example
 * buildDropdownConfig(DESIGNATION_DROPDOWN_CONFIG, { label: 'Proposed Designation', queryParamKey: 'designation_id' })
 */
export const buildDropdownConfig = (baseConfig, overrides = {}) => ({
    ...baseConfig,
    ...overrides,
});
