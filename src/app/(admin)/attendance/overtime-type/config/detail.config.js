import { OVERTIME_TYPE_CONFIG } from './module.config';

// ─── Single Source of Truth for Details Actions ───
export const OVERTIME_TYPE_DETAILS_ACTIONS = OVERTIME_TYPE_CONFIG.detailsActions;

/**
 * Detail Configuration Descriptor: Overtime Type
 * Overtime Type displays details in ViewOvertimeTypeModal (`hasDetailsPage: false`);
 * this descriptor satisfies the 3-Config Standard and maintains SSOT for actions.
 */
export const overtimeTypeDetailConfig = {
  guideId: 'overtime.type',
  title: (record) => record?.overtime_name || 'Overtime Type Details',
  subtitle: (record) => record?.company_name || '',
  status: (record) => (record?.is_active ? 'active' : 'inactive'),
  actions: OVERTIME_TYPE_DETAILS_ACTIONS,
  sections: [
    {
      title: 'Overtime Type Specifications',
      icon: 'solar:settings-broken',
      fields: [
        { label: 'Overtime Name', key: 'overtime_name' },
        { label: 'Company Name', key: 'company_name' },
        { label: 'Calculation Type', key: 'calculation_type', type: 'badge' },
        {
          label: 'Rate Multiplier',
          key: 'rate_multiplier',
          fontMonospace: true,
          render: (val) => (val ? `${val}x` : '—'),
        },
        { label: 'Status', key: 'is_active', type: 'status' },
        { label: 'Description', key: 'description', type: 'textBlock', col: 12 },
      ],
    },
  ],
};

export default overtimeTypeDetailConfig;
