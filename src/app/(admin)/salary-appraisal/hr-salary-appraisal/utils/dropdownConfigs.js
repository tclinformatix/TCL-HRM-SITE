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

/** Approval statuses and workflow statuses in one filter. */
export const APPRAISAL_STATUS_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'status',
    label: 'Status',
    isStatic: true,
    options: [
        { value: 'draft', label: 'Draft' },
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'rejected', label: 'Rejected' },
        { value: 'applied', label: 'Applied' },
        { value: 'scheduled', label: 'Scheduled' },
    ],
};
