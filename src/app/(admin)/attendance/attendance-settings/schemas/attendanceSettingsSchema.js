import { z } from 'zod';
import { zRequiredId, zOptionalId, zRequiredNumber, toOptionalNumber } from '@/core';

const punchMinutesField = z
  .preprocess(
    (val) => {
      if (val === null || val === undefined) return null;
      return toOptionalNumber(val);
    },
    z
      .number({ error: 'Must be a valid number of minutes.' })
      .min(0, 'Minutes cannot be negative.')
      .max(1440, 'Cannot exceed 1440 minutes (24 hours).')
      .nullable()
  )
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
  company: zRequiredId('Company selection is required.'),
  standard_work_hours: zRequiredNumber({
    invalidMessage: 'Standard work hours must be a number.',
    min: 1,
    minMessage: 'Standard work hours must be at least 1 hour.',
    max: 24,
    maxMessage: 'Standard work hours cannot exceed 24 hours.',
  }).default(8),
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
  lock_day_of_month: zRequiredNumber({
    invalidMessage: 'Lock day must be a number.',
    min: 1,
    minMessage: 'Lock day must be between 1 and 31.',
    max: 31,
    maxMessage: 'Lock day must be between 1 and 31.',
  }).default(5),
  punch_before_shift_minutes: punchMinutesField,
  punch_after_shift_minutes: punchMinutesField,
  day_start_time: dayStartTimeField,
});

export const editAttendanceSettingsSchema = attendanceSettingsSchema.extend({
  company: zOptionalId(),
});

export default attendanceSettingsSchema;
