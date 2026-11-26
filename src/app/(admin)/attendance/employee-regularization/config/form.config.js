import { z } from 'zod';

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

/**
 * Mode B Validation Schema — Review Employee Regularization Request
 */
export const reviewRegularizationSchema = z
  .object({
    approved_status: z.string().trim().min(1, 'Approved status is required'),
    leave_type: z.union([z.string(), z.number()]).optional().default(''),
    check_in_time: z.string().optional().default(''),
    check_out_time: z.string().optional().default(''),
    reviewer_comments: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.approved_status === 'on_leave') {
      if (!data.leave_type || !String(data.leave_type).trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['leave_type'],
          message: 'Leave type is required when approving On Leave.',
        });
      }
    } else if (!data.check_in_time && !data.check_out_time) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['check_in_time'],
        message: 'Please provide at least an approved check-in or check-out time.',
      });
    }
  });

/**
 * Builds the exact backend payload for PATCH /employee-regularization/:id/update/
 */
export function buildReviewRegularizationPayload(values, dateVal) {
  const payload = {
    reviewer_comments: values.reviewer_comments ?? '',
    approved_status: values.approved_status,
  };

  if (values.approved_status === 'on_leave') {
    payload.leave_type = values.leave_type;
    payload.approved_check_in_time = null;
    payload.approved_check_out_time = null;
  } else {
    payload.leave_type = null;
    payload.approved_check_in_time = values.check_in_time
      ? formatDateTime(dateVal, values.check_in_time)
      : null;
    payload.approved_check_out_time = values.check_out_time
      ? formatDateTime(dateVal, values.check_out_time)
      : null;
  }

  return payload;
}
