import { EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG } from './module.config';

// Single Source of Truth for Details Actions
export const EMPLOYEE_SPECIFIC_HOLIDAY_DETAILS_ACTIONS =
  EMPLOYEE_SPECIFIC_HOLIDAY_CONFIG.detailsActions;

export const employeeSpecificHolidayDetailConfig = {
  title: (record) => record?.employee_details?.employee_name || 'Holiday Details',
  subtitle: (record) => (record?.employee ? `ID: ${record.employee}` : ''),
  actions: EMPLOYEE_SPECIFIC_HOLIDAY_DETAILS_ACTIONS,
  sections: [
    {
      title: 'Holiday Details',
      icon: 'solar:user-broken',
      fields: [
        { label: 'Employee Name', key: 'employee_name' },
        { label: 'Employee ID', key: 'employee' },
        { label: 'Holiday Days', key: 'holiday_days' },
      ],
    },
  ],
};

export default employeeSpecificHolidayDetailConfig;
