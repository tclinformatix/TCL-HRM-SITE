import { z } from 'zod';
import { zOptionalId, zRequiredId } from '@/core';

const idArraySchema = z
  .array(z.union([z.string(), z.number()]).transform((v) => String(v)))
  .optional()
  .default([]);

export const PRODUCTION_CONFIGURATION_SCHEMA = z.object({
  wip_account: zRequiredId('Production WIP is required.'),
  absorbed_labour_account: zOptionalId(),
  absorbed_machine_account: zOptionalId(),
  absorbed_overhead_account: zOptionalId(),
  production_variance_account: zRequiredId('Production Variance is required.'),
  overhead_variance_account: zOptionalId(),
  scrap_loss_account: zOptionalId(),
  labour_spend_accounts: idArraySchema,
  machine_spend_accounts: idArraySchema,
  overhead_spend_accounts: idArraySchema,
  production_journal: zRequiredId('Production Journal is required.'),
  default_plant_warehouse: zOptionalId(),
  default_cost_center: zOptionalId(),
  co_product_cost_method: z.string().trim().optional().default('BOM_SHARE'),
  allow_over_production_percent: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v === null || v === undefined ? '' : String(v).trim()))
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0), {
      message: 'Allowed Over-production % must be 0 or greater.',
    })
    .optional()
    .default('10'),
});

const SCALAR_ID_FIELDS = [
  'wip_account',
  'absorbed_labour_account',
  'absorbed_machine_account',
  'absorbed_overhead_account',
  'production_variance_account',
  'overhead_variance_account',
  'scrap_loss_account',
  'production_journal',
  'default_plant_warehouse',
  'default_cost_center',
];

const ARRAY_ID_FIELDS = [
  'labour_spend_accounts',
  'machine_spend_accounts',
  'overhead_spend_accounts',
];

export const PRODUCTION_CONFIGURATION_DEFAULT_VALUES = {
  wip_account: '',
  absorbed_labour_account: '',
  absorbed_machine_account: '',
  absorbed_overhead_account: '',
  production_variance_account: '',
  overhead_variance_account: '',
  scrap_loss_account: '',
  labour_spend_accounts: [],
  machine_spend_accounts: [],
  overhead_spend_accounts: [],
  production_journal: '',
  default_plant_warehouse: '',
  default_cost_center: '',
  co_product_cost_method: 'BOM_SHARE',
  allow_over_production_percent: '10',
};

export function toProductionConfigInitialValues(record) {
  if (!record) return { ...PRODUCTION_CONFIGURATION_DEFAULT_VALUES };
  const next = { ...PRODUCTION_CONFIGURATION_DEFAULT_VALUES };
  SCALAR_ID_FIELDS.forEach((key) => {
    next[key] = record[key] != null ? String(record[key]) : '';
  });
  ARRAY_ID_FIELDS.forEach((key) => {
    next[key] = Array.isArray(record[key]) ? record[key].map(String) : [];
  });
  next.co_product_cost_method = record.co_product_cost_method || 'BOM_SHARE';
  next.allow_over_production_percent =
    record.allow_over_production_percent != null
      ? String(record.allow_over_production_percent)
      : '10';
  return next;
}

export function toProductionConfigPayload(values) {
  const payload = {};
  Object.entries(values || {}).forEach(([key, val]) => {
    if (Array.isArray(val)) {
      payload[key] = val;
    } else {
      payload[key] = val === '' ? null : val;
    }
  });
  return payload;
}

export const PRODUCTION_CONFIGURATION_FORM_CONFIG = {
  modelName: 'Production Configuration',
  schema: PRODUCTION_CONFIGURATION_SCHEMA,
  defaultValues: PRODUCTION_CONFIGURATION_DEFAULT_VALUES,
  initialValues: toProductionConfigInitialValues,
  transformSubmit: toProductionConfigPayload,
  sections: [
    {
      key: 'wip',
      title: 'Work in Progress & Conversion',
      icon: 'solar:buildings-3-broken',
      subtitle:
        'Components issued to an order are carried in WIP; labour, machine and overhead are charged to WIP at work-center rates against the absorbed accounts.',
      fields: [
        {
          name: 'wip_account',
          label: 'Production WIP',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          col: 4,
        },
        {
          name: 'absorbed_labour_account',
          label: 'Absorbed Labour',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
        {
          name: 'absorbed_machine_account',
          label: 'Absorbed Machine',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
        {
          name: 'absorbed_overhead_account',
          label: 'Absorbed Overhead',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
      ],
    },
    {
      key: 'variances',
      title: 'Variances & Losses',
      icon: 'solar:chart-square-broken',
      fields: [
        {
          name: 'production_variance_account',
          label: 'Production Variance',
          type: 'dropdown',
          lookupKind: 'account',
          required: true,
          helperText: 'WIP left over when an order is closed.',
          col: 4,
        },
        {
          name: 'overhead_variance_account',
          label: 'Overhead Under/Over Absorption',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
        {
          name: 'scrap_loss_account',
          label: 'Scrap / Normal Loss',
          type: 'dropdown',
          lookupKind: 'account',
          col: 4,
        },
      ],
    },
    {
      key: 'overhead-spend',
      title: 'Overhead True-up — Actual Spend',
      icon: 'solar:scale-broken',
      subtitle:
        'At month end, what the plant cost centers booked to these expense accounts is compared with what operation logs absorbed; the gap goes to Overhead Under/Over Absorption. Leave a kind empty to skip it.',
      fields: [
        {
          name: 'labour_spend_accounts',
          label: 'Labour Spend Accounts',
          type: 'searchableCheckboxList',
          lookupKind: 'accounts',
          helperText: 'Plant salaries, wages, overtime.',
          col: 4,
        },
        {
          name: 'machine_spend_accounts',
          label: 'Machine Spend Accounts',
          type: 'searchableCheckboxList',
          lookupKind: 'accounts',
          helperText: 'Machine hire, fuel, repairs.',
          col: 4,
        },
        {
          name: 'overhead_spend_accounts',
          label: 'Overhead Spend Accounts',
          type: 'searchableCheckboxList',
          lookupKind: 'accounts',
          helperText: 'Power, plant rent, supervision.',
          col: 4,
        },
      ],
    },
    {
      key: 'journal-defaults',
      title: 'Journal & Defaults',
      icon: 'solar:notebook-broken',
      fields: [
        {
          name: 'production_journal',
          label: 'Production Journal',
          type: 'dropdown',
          lookupKind: 'journal',
          required: true,
          col: 4,
        },
        {
          name: 'default_plant_warehouse',
          label: 'Default Plant Warehouse',
          type: 'dropdown',
          lookupKind: 'warehouse',
          col: 4,
        },
        {
          name: 'default_cost_center',
          label: 'Plant Cost Center',
          type: 'dropdown',
          lookupKind: 'costCenter',
          col: 4,
        },
        {
          name: 'co_product_cost_method',
          label: 'Co-product Costing',
          type: 'dropdown',
          isClearable: false,
          options: [
            { value: 'BOM_SHARE', label: 'Cost share set on the BOM' },
            { value: 'QUANTITY', label: 'In proportion to quantity' },
          ],
          col: 4,
        },
        {
          name: 'allow_over_production_percent',
          label: 'Allowed Over-production %',
          type: 'number',
          min: 0,
          step: '0.001',
          col: 4,
        },
      ],
    },
  ],
};

export default PRODUCTION_CONFIGURATION_FORM_CONFIG;
