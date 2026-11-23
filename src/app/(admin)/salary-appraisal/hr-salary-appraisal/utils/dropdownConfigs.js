/**
 * Dropdown Configuration Schemas for Employee Promotion and Appraisals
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
    label: 'Salary Change',
    isStatic: true,
};

export const ACTION_TYPE_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'action_type',
    label: 'Action Type',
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
