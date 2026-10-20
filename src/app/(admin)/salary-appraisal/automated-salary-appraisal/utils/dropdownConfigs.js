/**
 * Dropdown Configuration Schemas for Automated Salary Appraisal Management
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

export const APPROVAL_STATUS_DROPDOWN_CONFIG = {
    apiKey: 'static',
    queryParamKey: 'approval_status',
    label: 'Approval Status',
    isStatic: true,
};
