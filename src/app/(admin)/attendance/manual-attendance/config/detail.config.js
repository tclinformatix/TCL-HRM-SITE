import { MANUAL_ATTENDANCE_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const MANUAL_ATTENDANCE_DETAILS_ACTIONS = MANUAL_ATTENDANCE_CONFIG.detailsActions;

/**
 * Detail Configuration Descriptor: Manual Attendance
 * Manual Attendance is edited inline on the listing view (`hasDetailsPage: false`);
 * this descriptor satisfies the 3-Config Standard and maintains SSOT for actions.
 */
export const manualAttendanceDetailConfig = {
  guideId: 'manual-attendance',
  title: (record) => record?.employee_name || 'Manual Attendance',
  subtitle: (record) =>
    record ? `Employee ID: ${record.employee_id || '—'} | Date: ${record.date || '—'}` : '',
  status: (record) => record?.status,
  actions: MANUAL_ATTENDANCE_DETAILS_ACTIONS,
  sections: [
    {
      title: 'Attendance Record',
      icon: 'solar:hand-stars-broken',
      fields: [
        { label: 'Employee ID', key: 'employee_id', fontMonospace: true },
        { label: 'Employee Name', key: 'employee_name' },
        { label: 'Date', key: 'date', type: 'date' },
        { label: 'Status', key: 'status', type: 'status' },
        { label: 'Check-in Time', key: 'check_in_time' },
        { label: 'Check-out Time', key: 'check_out_time' },
        { label: 'Check-in Location', key: 'check_in_location' },
        { label: 'Check-out Location', key: 'check_out_location' },
        { label: 'Remarks', key: 'manually_attendance_notes', type: 'textBlock', col: 12 },
      ],
    },
  ],
};

export default manualAttendanceDetailConfig;
