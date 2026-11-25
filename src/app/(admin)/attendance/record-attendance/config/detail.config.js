import { RECORD_ATTENDANCE_CONFIG } from './module.config';

// Single Source of Truth for Details Actions
export const RECORD_ATTENDANCE_DETAILS_ACTIONS = RECORD_ATTENDANCE_CONFIG.detailsActions;

export const recordAttendanceDetailConfig = {
  title: (record) => record?.employee_name || 'Attendance Record Details',
  subtitle: (record) => (record?.employee ? `Employee ID: ${record.employee}` : ''),
  actions: RECORD_ATTENDANCE_DETAILS_ACTIONS,
  sections: [
    {
      title: 'Attendance & Punches',
      icon: 'solar:clipboard-check-broken',
      fields: [
        { label: 'Employee', key: 'employee_name' },
        { label: 'Check In', key: 'check_in_time' },
        { label: 'Check Out', key: 'check_out_time' },
        { label: 'Work Hours', key: 'workhours' },
        { label: 'Overtime Hours', key: 'overtime_hours' },
        { label: 'Status', key: 'status' },
      ],
    },
  ],
};

export default recordAttendanceDetailConfig;
