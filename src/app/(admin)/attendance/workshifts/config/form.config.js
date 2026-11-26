import { z } from 'zod';

const requiredSelection = (label) =>
  z
    .union([z.string(), z.number()], { required_error: `${label} is required.` })
    .refine((val) => val !== '' && val !== null && val !== undefined && Number(val) > 0, {
      message: `${label} is required.`,
    });

const TIME_PATTERN = /^\d{2}:\d{2}(:\d{2})?$/;

/**
 * Normalizes a time input value ("HH:mm" or "HH:mm:ss") into backend "HH:mm:ss" format.
 */
export function normalizeTimeToSeconds(timeValue) {
  if (!timeValue) return '';
  const trimmed = String(timeValue).trim();
  const parts = trimmed.split(':');
  if (parts.length === 2) {
    return `${parts[0]}:${parts[1]}:00`;
  }
  return trimmed;
}

/**
 * Lean Mode B Zod schema for creating a Work Shift.
 */
export const workShiftSchema = z.object({
  company: requiredSelection('Company'),
  location: requiredSelection('Location'),
  department: requiredSelection('Department'),
  name: z.string().trim().min(1, 'Shift name is required.'),
  start_time: z
    .string()
    .min(1, 'Start time is required.')
    .regex(TIME_PATTERN, 'Start time must be in HH:mm or HH:mm:ss format.'),
  end_time: z
    .string()
    .min(1, 'End time is required.')
    .regex(TIME_PATTERN, 'End time must be in HH:mm or HH:mm:ss format.'),
  break_duration_minutes: z.coerce
    .number({ invalid_type_error: 'Break duration must be a number.' })
    .min(0, 'Break duration cannot be negative.')
    .default(60),
  grace_period_minutes: z.coerce
    .number({ invalid_type_error: 'Grace period must be a number.' })
    .min(0, 'Grace period cannot be negative.')
    .max(120, 'Grace period cannot exceed 120 minutes.')
    .default(15),
  repeat_late_schedule: z.coerce
    .number({ invalid_type_error: 'Repeat late schedule must be a number.' })
    .min(0, 'Repeat late schedule cannot be negative.')
    .default(0),
  flexible_hours: z.boolean().default(false),
  is_night_shift: z.boolean().default(false),
});

export const editWorkShiftSchema = workShiftSchema.extend({});

/**
 * Serializes validated form values to the Work Shift backend API contract.
 */
export function buildWorkShiftPayload(values) {
  return {
    company: [Number(values.company)],
    location: [Number(values.location)],
    department: [Number(values.department)],
    name: String(values.name).trim(),
    start_time: normalizeTimeToSeconds(values.start_time),
    end_time: normalizeTimeToSeconds(values.end_time),
    break_duration_minutes: Number(values.break_duration_minutes ?? 0),
    flexible_hours: Boolean(values.flexible_hours),
    grace_period_minutes: Number(values.grace_period_minutes ?? 0),
    is_night_shift: Boolean(values.is_night_shift),
    repeat_late_schedule: Number(values.repeat_late_schedule ?? 0),
  };
}

export default workShiftSchema;
