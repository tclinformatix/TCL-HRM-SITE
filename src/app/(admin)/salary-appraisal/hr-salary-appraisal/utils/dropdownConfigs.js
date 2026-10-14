/**
 * Dropdown Configuration Schemas for Employee Salary Appraisal Management
 * Integrates with useDependencyDropdowns and UniversalSearchableDropdown.
 */
import {
    EMPLOYEE_DROPDOWN_CONFIG,
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
    STATUS_DROPDOWN_CONFIG,
    buildDropdownConfig,
} from '@/utils/dropdownConfigs';

export {
    EMPLOYEE_DROPDOWN_CONFIG,
    DESIGNATION_DROPDOWN_CONFIG,
    SALARY_STRUCTURE_DROPDOWN_CONFIG,
    LOCATION_DROPDOWN_CONFIG,
    DEPARTMENT_DROPDOWN_CONFIG,
    STATUS_DROPDOWN_CONFIG,
    buildDropdownConfig,
};

export const APPRAISAL_TYPE_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'appraisal_type',
    label: 'Appraisal Type',
    isStatic: true,
};

export const APPLIED_STATUS_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'is_applied',
    label: 'Status',
    isStatic: true,
    options: [
        { value: 'true', label: 'Applied' },
        { value: 'false', label: 'Scheduled' },
    ],
};
