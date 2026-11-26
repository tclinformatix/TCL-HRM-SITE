import { z } from 'zod';

const punchMinutesField = z
  .union([
    z.null(),
    z.coerce
      .number({ invalid_type_error: 'Must be a valid number of minutes.' })
      .min(0, 'Minutes cannot be negative.')
      .max(1440, 'Cannot exceed 1440 minutes (24 hours).'),
  ])
  .optional()
  .default(null);

const dayStartTimeField = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Day start time must be in HH:mm format.')
  .default('00:00');

export const punchWindowSchema = z.object({
  punch_before_shift_minutes: punchMinutesField,
  punch_after_shift_minutes: punchMinutesField,
  day_start_time: dayStartTimeField,
});

export const attendanceSettingsSchema = z.object({
  company: z.coerce.string().min(1, 'Company selection is required.'),
  standard_work_hours: z.coerce
    .number({ invalid_type_error: 'Standard work hours must be a number.' })
    .min(1, 'Standard work hours must be at least 1 hour.')
    .max(24, 'Standard work hours cannot exceed 24 hours.')
    .default(8),
  week_start_date: z.union([z.string(), z.number()]).default('monday'),
  working_days: z
    .array(z.string())
    .min(1, 'Please select at least one working day.')
    .default([]),
  tracking_methods: z
    .array(z.string())
    .min(1, 'Please select at least one tracking method.')
    .default([]),
  overtime_enabled: z.boolean().default(true),
  geolocation_required: z.boolean().default(false),
  strict_attendance: z.boolean().default(false),
  auto_lock_enabled: z.boolean().default(true),
  lock_day_of_month: z.coerce
    .number({ invalid_type_error: 'Lock day must be a number.' })
    .min(1, 'Lock day must be between 1 and 31.')
    .max(31, 'Lock day must be between 1 and 31.')
    .default(5),
  punch_before_shift_minutes: punchMinutesField,
  punch_after_shift_minutes: punchMinutesField,
  day_start_time: dayStartTimeField,
});

export const editAttendanceSettingsSchema = attendanceSettingsSchema.extend({
  company: z.coerce.string().optional(),
});

export default attendanceSettingsSchema;
