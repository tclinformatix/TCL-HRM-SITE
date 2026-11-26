import { z } from 'zod';
import { todayDhaka } from '@/utils/dhakaDate';

const dhakaTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatDhakaTimeHHmm(dateObj) {
  const parts = dhakaTimeFormatter.formatToParts(dateObj);
  const rawHour = parts.find((p) => p.type === 'hour')?.value ?? '';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '';
  if (!rawHour || !minute) return '';
  const hour = rawHour === '24' ? '00' : rawHour.padStart(2, '0');
  return `${hour}:${minute.padStart(2, '0')}`;
}

/**
 * Extracts HH:mm (in company timezone Asia/Dhaka for timezone-aware timestamps)
 * from ISO timestamps, space-delimited datetimes, or bare time strings.
 */
export function extractTimeValue(timeStr, fallback = '') {
  if (!timeStr) return fallback;
  const raw = String(timeStr).trim();
  if (!raw) return fallback;

  // Timezone-aware ISO or space-delimited timestamp (e.g. 2026-10-01T09:00:00+06:00 or ...Z)
  if (/[T ]/.test(raw) && /(?:[Zz]|[+-]\d{2}:?\d{2})$/.test(raw)) {
    const normalizedIso = raw.includes('T') ? raw : raw.replace(' ', 'T');
    const dateObj = new Date(normalizedIso);
    if (!Number.isNaN(dateObj.getTime())) {
      const formatted = formatDhakaTimeHHmm(dateObj);
      if (formatted) return formatted;
    }
  }

  if (raw.includes(' ')) {
    const timePart = raw.split(' ')[1] || '';
    return timePart.slice(0, 5) || fallback;
  }
  if (raw.includes('T')) {
    const timePart = raw.split('T')[1] || '';
    return timePart.slice(0, 5) || fallback;
  }
  return raw.slice(0, 5) || fallback;
}

const formatDateTime = (dateVal, timeVal) => {
  if (!dateVal || !timeVal) return null;
  const hhmm = String(timeVal).trim().slice(0, 5);
  return hhmm ? `${dateVal} ${hhmm}:00` : null;
};

const validateRegularizationRules = (data, ctx) => {
  if (data.requested_status === 'on_leave') {
    if (!data.leave_type || !String(data.leave_type).trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['leave_type'],
        message: 'Leave type is required when requesting On Leave.',
      });
    }
    return;
  }

  const checkIn = String(data.check_in_time || '').trim().slice(0, 5);
  const checkOut = String(data.check_out_time || '').trim().slice(0, 5);

  if (!checkIn && !checkOut) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['check_in_time'],
      message: 'Please provide at least a check-in or check-out time.',
    });
    return;
  }

  if (checkIn && checkOut && checkOut <= checkIn) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['check_out_time'],
      message: 'Check-out time must be after check-in time.',
    });
  }
};

/**
 * Mode B Validation Schema — Create My Regularization Request
 */
export const createRegularizationRequestSchema = z
  .object({
    company: z.union([z.string(), z.number()]).refine((v) => String(v ?? '').trim() !== '', {
      message: 'Company is required',
    }),
    date: z
      .string()
      .trim()
      .min(1, 'Date is required')
      .refine((v) => v <= todayDhaka(), {
        message: 'Date cannot be in the future',
      }),
    requested_status: z.string().trim().min(1, 'Requested status is required'),
    leave_type: z.union([z.string(), z.number()]).optional().default(''),
    check_in_time: z.string().optional().default(''),
    check_out_time: z.string().optional().default(''),
    reason: z.string().trim().min(1, 'Reason is required'),
  })
  .superRefine(validateRegularizationRules);

/**
 * Mode B Validation Schema — Edit My Regularization Request
 */
export const editRegularizationRequestSchema = z
  .object({
    requested_status: z.string().trim().min(1, 'Requested status is required'),
    leave_type: z.union([z.string(), z.number()]).optional().default(''),
    check_in_time: z.string().optional().default(''),
    check_out_time: z.string().optional().default(''),
    reason: z.string().trim().min(1, 'Reason is required'),
  })
  .superRefine(validateRegularizationRules);

/**
 * Builds the exact backend payload for POST /my-regularization-request/create/
 */
export function buildCreateRegularizationPayload(values, attendanceRecordId) {
  const payload = {
    attendance_record_id: attendanceRecordId,
    date: values.date,
    reason: String(values.reason || '').trim(),
    requested_status: values.requested_status,
  };

  if (values.requested_status === 'on_leave') {
    payload.leave_type = values.leave_type;
    payload.requested_check_in_time = null;
    payload.requested_check_out_time = null;
  } else {
    if (values.check_in_time) {
      payload.requested_check_in_time = formatDateTime(values.date, values.check_in_time);
    }
    if (values.check_out_time) {
      payload.requested_check_out_time = formatDateTime(values.date, values.check_out_time);
    }
  }

  return payload;
}

/**
 * Builds the exact backend payload for PATCH /my-regularization-request/:id/update/
 */
export function buildEditRegularizationPayload(values, dateVal) {
  const payload = {
    reason: String(values.reason || '').trim(),
    requested_status: values.requested_status,
  };

  if (values.requested_status === 'on_leave') {
    payload.leave_type = values.leave_type;
    payload.requested_check_in_time = null;
    payload.requested_check_out_time = null;
  } else {
    payload.leave_type = null;
    payload.requested_check_in_time = values.check_in_time
      ? formatDateTime(dateVal, values.check_in_time)
      : null;
    payload.requested_check_out_time = values.check_out_time
      ? formatDateTime(dateVal, values.check_out_time)
      : null;
  }

  return payload;
}
