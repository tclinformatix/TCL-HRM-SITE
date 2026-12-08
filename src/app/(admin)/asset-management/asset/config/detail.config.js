import { AppBadge, formatAmount, formatDateText, StatusBadge } from '@/core';
import {
  BOOLEAN_FIELD_KEYS,
  humanizeAssetFieldKey,
  normalizeRequirementLevel,
} from './form.config';

const SPEC_KEYS = [
  'brand',
  'model',
  'serial_no',
  'year_of_manufacture',
  'chassis_no',
  'engine_no',
  'registration_no',
  'registration_expiry',
  'address',
  'land_area',
  'land_area_unit',
  'gps_coordinates',
  'ip_address',
  'mac_address',
  'hostname',
  'os_version',
  'capacity',
  'capacity_unit',
  'requires_fuel_log',
  'requires_meter_log',
  'requires_work_log',
];

export const ASSET_DETAIL_CONFIG = {
  title: (record) => record?.name || 'Asset Details',
  subtitle: (record) =>
    [record?.asset_code, record?.category_name, record?.sub_category_name]
      .filter(Boolean)
      .join(' · '),
  status: (record) => record?.status,
  status_display: (record) => record?.status_display || record?.status,
  fallbackUrl: '/asset-management/asset',
  guideId: 'asset/detail',
  sections: (record) => {
    const reqs = record?.field_requirements || {};
    const isVisible = (key) => normalizeRequirementLevel(reqs[key]) !== 'HIDDEN';

    const specFields = SPEC_KEYS.filter((key) => {
      if (!isVisible(key)) return false;
      const val = record?.[key];
      if (BOOLEAN_FIELD_KEYS.has(key)) return true;
      return reqs[key] !== undefined || (val !== null && val !== undefined && val !== '');
    }).map((key) => {
      if (BOOLEAN_FIELD_KEYS.has(key)) {
        const enabled = Boolean(record?.[key]);
        return {
          label: humanizeAssetFieldKey(key),
          render: () => (
            <AppBadge variant={enabled ? 'success' : 'secondary'} size="sm">
              {enabled ? 'Yes' : 'No'}
            </AppBadge>
          ),
        };
      }
      if (key === 'land_area_unit') {
        return {
          label: 'Land Area Unit',
          value: record?.land_area_unit_display || record?.land_area_unit || '—',
        };
      }
      return {
        label: humanizeAssetFieldKey(key),
        value: record?.[key] ?? '—',
      };
    });

    const dep = record?.asset_depreciation || {};

    return [
      {
        title: 'Identity & Assignment',
        icon: 'solar:box-minimalistic-broken',
        fields: [
          { label: 'Asset Code', value: record?.asset_code || '—', mono: true },
          { label: 'Asset Name', value: record?.name || '—' },
          {
            label: 'Status',
            render: () => (
              <StatusBadge value={record?.status_display || record?.status || '—'} />
            ),
          },
          { label: 'Company', value: record?.company_name || '—' },
          { label: 'Category', value: record?.category_name || '—' },
          { label: 'Sub Category', value: record?.sub_category_name || '—' },
          {
            label: 'Current Location',
            value: record?.current_location_name || record?.current_location || '—',
          },
          {
            label: 'Project',
            value: record?.project_name || record?.project || '—',
          },
          {
            label: 'Custodian',
            value: record?.custodian_name || record?.custodian || '—',
          },
        ],
      },
      ...(specFields.length > 0
        ? [
            {
              title: 'Specifications & Operational Flags',
              icon: 'solar:tuning-2-broken',
              fields: specFields,
            },
          ]
        : []),
      {
        title: 'Financial, Warranty & Insurance',
        icon: 'solar:wallet-money-broken',
        fields: [
          {
            label: 'Purchase Date',
            value: record?.purchase_date ? formatDateText(record.purchase_date) : '—',
          },
          {
            label: 'Purchase Cost',
            value:
              record?.purchase_cost !== null &&
              record?.purchase_cost !== undefined &&
              record?.purchase_cost !== ''
                ? formatAmount(record.purchase_cost)
                : '—',
            mono: true,
          },
          {
            label: 'Warranty End Date',
            value: record?.warranty_end_date ? formatDateText(record.warranty_end_date) : '—',
          },
          { label: 'Insurance Policy No', value: record?.insurance_policy_no || '—', mono: true },
          {
            label: 'Insurance Expiry',
            value: record?.insurance_expiry ? formatDateText(record.insurance_expiry) : '—',
          },
          {
            label: 'Insured Value',
            value:
              record?.insured_value !== null &&
              record?.insured_value !== undefined &&
              record?.insured_value !== ''
                ? formatAmount(record.insured_value)
                : '—',
            mono: true,
          },
        ],
      },
      {
        title: 'Depreciation Policy (Inherited from Category)',
        icon: 'solar:chart-square-broken',
        fields: [
          {
            label: 'Is Depreciable',
            render: () => (
              <AppBadge variant={dep?.is_depreciable ? 'success' : 'secondary'} size="sm">
                {dep?.is_depreciable ? 'Yes' : 'No'}
              </AppBadge>
            ),
          },
          { label: 'Depreciation Method', value: dep?.depreciation_method || '—' },
          { label: 'Convention', value: dep?.convention || '—' },
          {
            label: 'Useful Life',
            value: dep?.useful_life_months ? `${dep.useful_life_months} months` : '—',
            mono: true,
          },
          {
            label: 'Residual Percent',
            value:
              dep?.residual_percent !== null && dep?.residual_percent !== undefined
                ? `${dep.residual_percent}%`
                : '—',
            mono: true,
          },
          {
            label: 'Depreciation Rate',
            value:
              dep?.depreciation_rate !== null && dep?.depreciation_rate !== undefined
                ? `${dep.depreciation_rate}%`
                : '—',
            mono: true,
          },
        ],
      },
    ];
  },
};

export default ASSET_DETAIL_CONFIG;
