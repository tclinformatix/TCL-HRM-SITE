import { z } from 'zod';
import { todayDhaka } from '@/utils/dhakaDate';

export const NO_TIME_STATUSES = ['absent', 'holiday', 'on_leave'];

export const DEFAULT_STATUS_OPTIONS = [
  { value: 'present', label: 'Present', variant: 'success' },
  { value: 'absent', label: 'Absent', variant: 'danger' },
  { value: 'late', label: 'Late', variant: 'warning' },
  { value: 'half_day', label: 'Half Day', variant: 'info' },
  { value: 'on_leave', label: 'On Leave', variant: 'secondary' },
  { value: 'exchanged_leave', label: 'Exchanged Leave', variant: 'dark' },
  { value: 'holiday', label: 'Holiday', variant: 'primary' },
];

/**
 * Extracts normalized HH:mm string from "HH:mm", "HH:mm:ss", or ISO timestamp strings.
 */
export function parseTimeHHmm(timeStr) {
  if (!timeStr) return '';
  const raw = String(timeStr).trim();
  if (!raw) return '';

  if (raw.includes('T')) {
    const dateObj = new Date(raw);
    if (!Number.isNaN(dateObj.getTime())) {
      return dateObj.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  }

  const parts = raw.split(':');
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
  return raw;
}

/**
 * Normalizes "HH:mm" to "HH:mm:00" for backend API payloads (or null if blank).
 */
export function formatTimeForApi(timeStr) {
  if (!timeStr) return null;
  const raw = String(timeStr).trim();
  if (!raw) return null;
  return raw.split(':').length === 2 ? `${raw}:00` : raw;
}

/**
 * A single punch comes back with identical in/out times, which the API rejects
 * (check-out must be after check-in), so editing starts with check-out 1 min later.
 * 23:59 is left as is: rolling over to 00:00 would put check-out before check-in.
 */
export function bumpCheckOutIfSameAsCheckIn(checkIn, checkOut) {
  if (!checkIn || checkIn !== checkOut) return checkOut;
  const [hours, minutes] = checkIn.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + 1;
  if (!Number.isFinite(totalMinutes) || totalMinutes >= 24 * 60) return checkOut;
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(Math.floor(totalMinutes / 60))}:${pad(totalMinutes % 60)}`;
}

/**
 * Mode B Validation Schema — Bulk Update Attendance Modal
 */
export const bulkManualAttendanceSchema = z
  .object({
    company: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
      message: 'Company is required',
    }),
    start_date: z.string().trim().min(1, 'Start date is required'),
    end_date: z.string().trim().min(1, 'End date is required'),
    location: z.union([z.string(), z.number()]).optional().default(''),
    department: z.union([z.string(), z.number()]).optional().default(''),
    employee_ids: z
      .array(z.union([z.string(), z.number()]).transform(String))
      .min(1, 'Please select at least one employee'),
    status: z.string().trim().min(1, 'Status is required'),
    leave_id: z.union([z.string(), z.number()]).optional().default(''),
    check_in_time: z.string().optional().default(''),
    check_out_time: z.string().optional().default(''),
    check_in_location: z.string().optional().default(''),
    check_out_location: z.string().optional().default(''),
    manually_attendance_notes: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    const today = todayDhaka();
    if (data.start_date && data.start_date > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['start_date'],
        message: 'Start date cannot be in the future',
      });
    }
    if (data.end_date && data.end_date > today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End date cannot be in the future',
      });
    }
    if (data.start_date && data.end_date && data.end_date < data.start_date) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['end_date'],
        message: 'End date cannot be before start date',
      });
    }

    if (data.status === 'on_leave') {
      if (!data.leave_id || !String(data.leave_id).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['leave_id'],
          message: 'Leave type is required when status is On Leave',
        });
      }
      return;
    }

    if (!NO_TIME_STATUSES.includes(data.status)) {
      if (!data.check_in_time) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_in_time'],
          message: 'Check-in time is required',
        });
      }
      if (!data.check_out_time) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_out_time'],
          message: 'Check-out time is required',
        });
      }
      if (data.check_in_time && data.check_out_time && data.check_out_time <= data.check_in_time) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_out_time'],
          message: 'Check-out time must be after check-in time',
        });
      }
    }
  });

/**
 * Builds the exact backend payload for PATCH /manual-attendance/bulk-update/
 */
export function buildBulkManualAttendancePayload(values) {
  const isNoTime = NO_TIME_STATUSES.includes(values.status);
  const payload = {
    employee_ids: (values.employee_ids || []).map(String),
    start_date: values.start_date,
    end_date: values.end_date,
    status: values.status,
    check_in_time: isNoTime ? null : formatTimeForApi(values.check_in_time),
    check_out_time: isNoTime ? null : formatTimeForApi(values.check_out_time),
    check_in_location: isNoTime ? null : values.check_in_location || null,
    check_out_location: isNoTime ? null : values.check_out_location || null,
    remarks: values.manually_attendance_notes || '',
  };

  if (values.status === 'on_leave') {
    payload.leave_id = values.leave_id ? Number(values.leave_id) : null;
  }

  return payload;
}

/**
 * Builds the exact backend payload for POST /manual-attendance/create/
 */
export function buildInlineCreatePayload(editingData, record, companyId) {
  const payload = {
    company_id: Number(companyId),
    employee_id: record.employee_id,
    date: record.date,
    status: editingData.status,
    check_in_time: formatTimeForApi(editingData.check_in_time),
    check_out_time: formatTimeForApi(editingData.check_out_time),
    check_in_location: editingData.check_in_location || null,
    check_out_location: editingData.check_out_location || null,
    manually_attendance_notes: editingData.manually_attendance_notes || null,
  };

  if (editingData.status === 'on_leave') {
    payload.leave_id = editingData.leave_id ? Number(editingData.leave_id) : null;
  }

  return payload;
}

/**
 * Builds the exact backend payload for PATCH /manual-attendance/update/
 */
export function buildInlineUpdatePayload(editingData, record) {
  const payload = {
    employee_id: record.employee_id,
    date: record.date,
    status: editingData.status,
    check_in_time: formatTimeForApi(editingData.check_in_time),
    check_out_time: formatTimeForApi(editingData.check_out_time),
    check_in_location: editingData.check_in_location || null,
    check_out_location: editingData.check_out_location || null,
    manually_attendance_notes: editingData.manually_attendance_notes || null,
    notes: null,
  };

  const originalStatus = record.status;
  const originalLeaveId = record.original_leave_id || record.leave_id;

  if (originalStatus === 'on_leave' && editingData.status !== 'on_leave') {
    payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null;
  } else if (originalStatus !== 'on_leave' && editingData.status === 'on_leave') {
    payload.new_leave_id = editingData.leave_id ? Number(editingData.leave_id) : null;
  } else if (originalStatus === 'on_leave' && editingData.status === 'on_leave') {
    payload.old_leave_id = originalLeaveId ? Number(originalLeaveId) : null;
    payload.new_leave_id = editingData.leave_id ? Number(editingData.leave_id) : null;
  }

  return payload;
}

/**
 * Determines whether inline row edits differ from the persisted record.
 */
export function isInlineEditDirty(editingData, record) {
  if (!record?.existing_record) return true;

  return (
    (editingData.status || '') !== (record.status || '') ||
    (editingData.check_in_time || '') !== parseTimeHHmm(record.check_in_time) ||
    (editingData.check_out_time || '') !== parseTimeHHmm(record.check_out_time) ||
    (editingData.check_in_location || '') !== (record.check_in_location || '') ||
    (editingData.check_out_location || '') !== (record.check_out_location || '') ||
    (editingData.manually_attendance_notes || '') !== (record.manually_attendance_notes || '') ||
    String(editingData.leave_id || '') !== String(record.original_leave_id || record.leave_id || '')
  );
}
