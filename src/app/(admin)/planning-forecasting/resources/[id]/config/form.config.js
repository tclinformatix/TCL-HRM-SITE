import { z } from 'zod'
import {
  ceilTo3Decimals,
  todayDhaka,
  zOptionalId,
  zRequiredId,
} from '@/core'
import { resourceApi } from '../../utils/resourceApi'

const requiredString = (label) => z.string().trim().min(1, `${label} is required.`)

const optionalNumberString = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
  .optional()
  .default('')

const requiredNumberString = (label) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
    .refine((v) => v.length > 0 && Number.isFinite(Number(v)), {
      message: `${label} is required.`,
    })

export const resourceEditSchema = z.object({
  name: requiredString('Resource Name'),
  code: z.string().trim().optional().default(''),
  resource_type: requiredString('Resource Type'),
  status: requiredString('Status'),
  reference_source: z.string().trim().optional().default('internal'),
  reference_id: z.string().trim().optional().default(''),
  employee: zOptionalId(),
  unit_of_measure: zOptionalId(),
  default_calendar: zOptionalId(),
  home_location_ref: zOptionalId(),
  department_ref: zOptionalId(),
  capacity_per_day: optionalNumberString,
  is_consumable: z.boolean().optional().default(false),
})

export function buildResourceEditFormConfig({ companyId = '' } = {}) {
  const resolveCompanyId = (_vals, { record } = {}) =>
    record?.company?.id ?? record?.company ?? companyId

  return {
    modelName: 'Resource',
    icon: 'solar:user-id-broken',
    size: 'lg',
    schema: resourceEditSchema,
    utilsApi: resourceApi.getUtils,
    defaultValues: {
      name: '',
      code: '',
      resource_type: 'machine',
      status: 'active',
      reference_source: 'internal',
      reference_id: '',
      employee: '',
      unit_of_measure: '',
      default_calendar: '',
      home_location_ref: '',
      department_ref: '',
      capacity_per_day: '',
      is_consumable: false,
    },
    initialValues: (record) => ({
      name: record?.name || '',
      code: record?.code || '',
      resource_type: record?.resource_type || 'machine',
      status: record?.status || 'active',
      reference_source: record?.reference_source || 'internal',
      reference_id: record?.reference_id || '',
      employee: String(record?.employee?.employee_id || record?.employee || ''),
      unit_of_measure: String(record?.unit_of_measure?.id || record?.unit_of_measure || ''),
      default_calendar: String(record?.default_calendar?.id || record?.default_calendar || ''),
      home_location_ref: String(record?.home_location_ref?.id || record?.home_location_ref || ''),
      department_ref: String(
        record?.department_ref?.employee_department_id ||
          record?.department_ref?.id ||
          record?.department_ref ||
          ''
      ),
      capacity_per_day:
        record?.capacity_per_day !== null && record?.capacity_per_day !== undefined
          ? ceilTo3Decimals(record.capacity_per_day).toFixed(3)
          : '',
      is_consumable: Boolean(record?.is_consumable),
    }),
    transformSubmit: (values) => ({
      resource_type: values.resource_type,
      name: String(values.name || '').trim(),
      code: values.code ? String(values.code).trim() : undefined,
      status: values.status,
      capacity_per_day:
        values.capacity_per_day === '' || values.capacity_per_day == null
          ? null
          : ceilTo3Decimals(values.capacity_per_day),
      is_consumable: Boolean(values.is_consumable),
      reference_source: values.reference_source || 'internal',
      reference_id: values.reference_id || null,
      employee: values.employee || null,
      unit_of_measure: values.unit_of_measure || null,
      default_calendar: values.default_calendar || null,
      home_location_ref: values.home_location_ref || null,
      department_ref: values.department_ref || null,
    }),
    fields: [
      {
        name: 'name',
        label: 'Resource Name',
        type: 'text',
        required: true,
        col: 6,
      },
      {
        name: 'code',
        label: 'Resource Code',
        type: 'text',
        col: 6,
      },
      {
        name: 'resource_type',
        label: 'Resource Type',
        type: 'dropdown',
        registryType: 'erp_pf_resource_type',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        required: true,
        isClearable: false,
        col: 4,
      },
      {
        name: 'status',
        label: 'Status',
        type: 'dropdown',
        registryType: 'erp_pf_resource_status',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        required: true,
        isClearable: false,
        col: 4,
      },
      {
        name: 'reference_source',
        label: 'Reference Source',
        type: 'dropdown',
        registryType: 'erp_pf_resource_reference_source',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        isClearable: false,
        col: 4,
      },
      {
        name: 'reference_id',
        label: 'Reference ID',
        type: 'text',
        col: 6,
      },
      {
        name: 'capacity_per_day',
        label: 'Capacity / day (Hours)',
        type: 'number',
        step: '0.001',
        col: 6,
      },
      {
        name: 'employee',
        label: 'Employee',
        type: 'dropdown',
        registryType: 'erp_pf_resource_employee',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        col: 6,
      },
      {
        name: 'unit_of_measure',
        label: 'Unit of Measure',
        type: 'dropdown',
        registryType: 'erp_pf_resource_uom',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        col: 6,
      },
      {
        name: 'default_calendar',
        label: 'Default Calendar',
        type: 'dropdown',
        registryType: 'erp_pf_resource_calendar',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        col: 4,
      },
      {
        name: 'home_location_ref',
        label: 'Home Location',
        type: 'dropdown',
        registryType: 'erp_pf_resource_location',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        col: 4,
      },
      {
        name: 'department_ref',
        label: 'Department',
        type: 'dropdown',
        registryType: 'erp_pf_resource_department',
        utilsApi: resourceApi.getUtils,
        companyId: resolveCompanyId,
        col: 4,
      },
      {
        name: 'is_consumable',
        label: 'Consumable',
        type: 'switch',
        col: 12,
      },
    ],
  }
}

export const resourceSkillSchema = z
  .object({
    skill: zRequiredId('Select a skill.'),
    proficiency: requiredString('Proficiency'),
    certified: z.boolean().optional().default(false),
    certified_until: z.string().trim().optional().default(''),
  })
  .superRefine((vals, ctx) => {
    if (vals.certified) {
      if (!vals.certified_until) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certified_until'],
          message: 'Certified Until date is required when certified.',
        })
      } else if (vals.certified_until < todayDhaka()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['certified_until'],
          message: 'Certified Until date must be today or later.',
        })
      }
    }
  })

export function buildResourceSkillFormConfig({ companyId = '' } = {}) {
  return {
    modelName: 'Skill',
    icon: 'solar:medal-star-broken',
    size: 'md',
    schema: resourceSkillSchema,
    utilsApi: resourceApi.skillUtils,
    defaultValues: {
      skill: '',
      proficiency: 'intermediate',
      certified: false,
      certified_until: '',
    },
    initialValues: (record) => ({
      skill: String(record?.skill || ''),
      proficiency: record?.proficiency || 'intermediate',
      certified: Boolean(record?.certified),
      certified_until: record?.certified_until ? String(record.certified_until).split('T')[0] : '',
    }),
    transformSubmit: (values, { isEdit }) => {
      const base = {
        proficiency: values.proficiency,
        certified: Boolean(values.certified),
        certified_until: values.certified ? values.certified_until : null,
        source: 'manual',
      }
      if (isEdit) return base
      return { skill: values.skill, ...base }
    },
    fields: [
      {
        name: 'skill',
        label: 'Skill',
        type: 'dropdown',
        registryType: 'erp_pf_resource_skill',
        utilsApi: resourceApi.skillUtils,
        companyId,
        required: true,
        editDisabled: true,
        col: 12,
      },
      {
        name: 'proficiency',
        label: 'Proficiency',
        type: 'dropdown',
        registryType: 'erp_pf_proficiency_choice',
        utilsApi: resourceApi.skillUtils,
        companyId,
        required: true,
        isClearable: false,
        col: 12,
      },
      {
        name: 'certified',
        label: 'Certified',
        type: 'switch',
        col: 12,
      },
      {
        name: 'certified_until',
        label: 'Certified Until',
        type: 'date',
        required: true,
        min: () => todayDhaka(),
        when: (vals) => Boolean(vals.certified),
        col: 12,
      },
    ],
  }
}

export const resourceRateSchema = z.object({
  rate_type: requiredString('Rate Type'),
  cost_basis: requiredString('Cost Basis'),
  hourly_rate: requiredNumberString('Hourly Rate'),
  daily_rate: optionalNumberString,
  currency: z.string().trim().optional().default('BDT'),
  effective_from: requiredString('Effective From date'),
  effective_to: z.string().trim().optional().default(''),
})

export function buildResourceRateFormConfig({ companyId = '' } = {}) {
  return {
    modelName: 'Rate',
    icon: 'solar:money-bag-broken',
    size: 'md',
    schema: resourceRateSchema,
    utilsApi: resourceApi.rateUtils,
    defaultValues: {
      rate_type: 'standard',
      cost_basis: 'hourly',
      hourly_rate: '',
      daily_rate: '',
      currency: 'BDT',
      effective_from: '',
      effective_to: '',
    },
    initialValues: (record) => ({
      rate_type: record?.rate_type || 'standard',
      cost_basis: record?.cost_basis || 'hourly',
      hourly_rate: record?.hourly_rate != null ? String(record.hourly_rate) : '',
      daily_rate: record?.daily_rate != null ? String(record.daily_rate) : '',
      currency: record?.currency || 'BDT',
      effective_from: record?.effective_from ? String(record.effective_from).split('T')[0] : '',
      effective_to: record?.effective_to ? String(record.effective_to).split('T')[0] : '',
    }),
    transformSubmit: (values) => ({
      rate_type: values.rate_type,
      currency: values.currency || 'BDT',
      hourly_rate: values.hourly_rate === '' ? null : ceilTo3Decimals(values.hourly_rate),
      daily_rate: values.daily_rate === '' ? null : ceilTo3Decimals(values.daily_rate),
      cost_basis: values.cost_basis,
      effective_from: values.effective_from,
      effective_to: values.effective_to || null,
      source: 'manual',
    }),
    fields: [
      {
        name: 'rate_type',
        label: 'Rate Type',
        type: 'dropdown',
        registryType: 'erp_pf_resource_rate_type',
        utilsApi: resourceApi.rateUtils,
        companyId,
        required: true,
        isClearable: false,
        col: 6,
      },
      {
        name: 'cost_basis',
        label: 'Cost Basis',
        type: 'dropdown',
        registryType: 'erp_pf_cost_basis_choice',
        utilsApi: resourceApi.rateUtils,
        companyId,
        required: true,
        isClearable: false,
        col: 6,
      },
      {
        name: 'hourly_rate',
        label: 'Hourly Rate',
        type: 'number',
        step: '0.001',
        required: true,
        col: 4,
      },
      {
        name: 'daily_rate',
        label: 'Daily Rate',
        type: 'number',
        step: '0.001',
        col: 4,
      },
      {
        name: 'currency',
        label: 'Currency',
        type: 'text',
        placeholder: 'BDT',
        col: 4,
      },
      {
        name: 'effective_from',
        label: 'Effective From',
        type: 'date',
        required: true,
        col: 6,
      },
      {
        name: 'effective_to',
        label: 'Effective To',
        type: 'date',
        col: 6,
      },
    ],
  }
}
