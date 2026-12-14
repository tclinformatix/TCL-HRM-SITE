import { z } from 'zod'
import { zRequiredId, zOptionalId } from '@/core'
import { calendarApi } from '../utils/calendarApi'
import { computeHours, parseImportHolidaysCsv } from '../utils/calendarUtils'

const requiredString = (label) =>
  z.string().trim().min(1, `${label} is required.`)

export const calendarCreateSchema = z.object({
  company: zRequiredId('Company is required.'),
  name: requiredString('Calendar Name'),
  calendar_type: requiredString('Type'),
  timezone: z.string().trim().optional().default('Asia/Dhaka'),
  is_default: z.boolean().optional().default(false),
  description: z.string().optional().default(''),
})

export const calendarEditSchema = z.object({
  company: zOptionalId(),
  name: requiredString('Calendar Name'),
  calendar_type: requiredString('Type'),
  timezone: z.string().trim().optional().default('Asia/Dhaka'),
  is_default: z.boolean().optional().default(false),
  description: z.string().optional().default(''),
})

export function buildCalendarFormConfig({ defaultCompanyId = '' } = {}) {
  return {
    modelName: 'Calendar',
    icon: 'solar:calendar-broken',
    size: 'md',
    schema: calendarCreateSchema,
    editSchema: calendarEditSchema,
    utilsApi: calendarApi.getUtils,
    defaultValues: () => ({
      company: defaultCompanyId ? String(defaultCompanyId) : '',
      name: '',
      calendar_type: 'standard',
      timezone: 'Asia/Dhaka',
      is_default: false,
      description: '',
    }),
    initialValues: (record) => {
      const companyVal = record?.company?.id ?? record?.company ?? defaultCompanyId ?? ''
      return {
        company: companyVal ? String(companyVal) : '',
        name: record?.name || '',
        calendar_type: record?.calendar_type || 'standard',
        timezone: record?.timezone || 'Asia/Dhaka',
        is_default: Boolean(record?.is_default),
        description: record?.description || '',
      }
    },
    transformSubmit: (values, { isEdit }) => {
      const body = {
        name: String(values.name || '').trim(),
        calendar_type: values.calendar_type || 'standard',
        timezone: String(values.timezone || '').trim() || 'Asia/Dhaka',
        is_default: Boolean(values.is_default),
        description: values.description || '',
      }
      if (!isEdit) {
        return { company: values.company, ...body }
      }
      return body
    },
    fields: [
      {
        name: 'company',
        label: 'Company',
        type: 'company',
        required: true,
        editDisabled: true,
        utilsApi: calendarApi.getUtils,
        col: 12,
      },
      {
        name: 'name',
        label: 'Calendar Name',
        type: 'text',
        required: true,
        placeholder: 'e.g. Site 6-day',
        col: 12,
      },
      {
        name: 'calendar_type',
        label: 'Type',
        type: 'dropdown',
        registryType: 'erp_pf_calendar_type',
        utilsApi: calendarApi.getUtils,
        required: true,
        isClearable: false,
        col: 6,
      },
      {
        name: 'timezone',
        label: 'Timezone',
        type: 'text',
        placeholder: 'Asia/Dhaka',
        col: 6,
      },
      {
        name: 'is_default',
        label: 'Set as company default (demotes the current default)',
        type: 'switch',
        col: 12,
      },
      {
        name: 'description',
        label: 'Description',
        type: 'textarea',
        rows: 2,
        col: 12,
      },
    ],
  }
}

export const calendarHolidaySchema = z.object({
  date: requiredString('Date'),
  name: requiredString('Name'),
  recurring: z.boolean().optional().default(false),
  is_working_override: z.boolean().optional().default(false),
})

export const CALENDAR_HOLIDAY_FORM_CONFIG = {
  modelName: 'Holiday',
  icon: 'solar:confetti-broken',
  size: 'md',
  schema: calendarHolidaySchema,
  defaultValues: {
    date: '',
    name: '',
    recurring: false,
    is_working_override: false,
  },
  transformSubmit: (values) => ({
    date: values.date,
    name: String(values.name || '').trim(),
    recurring: Boolean(values.recurring),
    is_working_override: Boolean(values.is_working_override),
  }),
  fields: [
    {
      name: 'date',
      label: 'Date',
      type: 'date',
      required: true,
      col: 5,
    },
    {
      name: 'name',
      label: 'Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Victory Day',
      col: 7,
    },
    {
      name: 'recurring',
      label: 'Annual (recurring)',
      type: 'switch',
      col: 6,
    },
    {
      name: 'is_working_override',
      label: 'Forced working',
      type: 'switch',
      col: 6,
    },
  ],
}

export const calendarShiftSchema = z.object({
  shift_name: requiredString('Shift Name'),
  start_time: requiredString('Start time'),
  end_time: requiredString('End time'),
})

export const CALENDAR_SHIFT_FORM_CONFIG = {
  modelName: 'Shift',
  icon: 'solar:clock-circle-broken',
  size: 'md',
  schema: calendarShiftSchema,
  defaultValues: {
    shift_name: '',
    start_time: '',
    end_time: '',
  },
  transformSubmit: (values) => ({
    shift_name: String(values.shift_name || '').trim(),
    start_time: values.start_time,
    end_time: values.end_time,
    hours: computeHours(values.start_time, values.end_time, 0),
  }),
  fields: [
    {
      name: 'shift_name',
      label: 'Shift Name',
      type: 'text',
      required: true,
      placeholder: 'e.g. Night Shift',
      col: 12,
    },
    {
      name: 'start_time',
      label: 'Start',
      type: 'time',
      required: true,
      col: 6,
    },
    {
      name: 'end_time',
      label: 'End',
      type: 'time',
      required: true,
      col: 6,
    },
  ],
}

export const importHolidaysSchema = z
  .object({
    from_hrm: z.boolean().default(true),
    raw: z.string().optional().default(''),
  })
  .superRefine((vals, ctx) => {
    if (!vals.from_hrm) {
      const parsed = parseImportHolidaysCsv(vals.raw)
      if (parsed.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['raw'],
          message: 'Paste at least one "YYYY-MM-DD, Name" line.',
        })
      }
    }
  })
