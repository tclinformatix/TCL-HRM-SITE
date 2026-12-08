import {
  DETAILS_ACTIONS,
  ceilTo3Decimals,
  formatDateText,
  smartHumanizeLabel,
} from '@/core'

const capitalizeWords = (str) => {
  if (!str) return '—'
  return String(str)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const formatCapacity = (val) =>
  val !== null && val !== undefined && val !== ''
    ? `${ceilTo3Decimals(val).toFixed(3)} h/day`
    : '—'

export const RESOURCE_DETAIL_CONFIG = {
  title: (rec) => rec?.name || 'Resource Details',
  subtitle: (rec) =>
    [rec?.code, rec?.resource_type ? smartHumanizeLabel(rec.resource_type) : null]
      .filter(Boolean)
      .join(' · '),
  status: (rec) => rec?.status,
  actions: [DETAILS_ACTIONS.EDIT, DETAILS_ACTIONS.DELETE, DETAILS_ACTIONS.HISTORY],
  stats: (rec) => [
    {
      label: 'Resource Type',
      value: rec?.resource_type ? capitalizeWords(rec.resource_type) : '—',
      icon: 'solar:box-minimalistic-broken',
      variant: 'primary',
    },
    {
      label: 'Capacity / Day',
      value: formatCapacity(rec?.capacity_per_day),
      icon: 'solar:clock-circle-broken',
      variant: 'info',
    },
    {
      label: 'Consumable',
      value: rec?.is_consumable ? 'Yes' : 'No',
      icon: 'solar:layers-broken',
      variant: rec?.is_consumable ? 'warning' : 'secondary',
    },
    {
      label: 'Source',
      value: rec?.reference_source ? capitalizeWords(rec.reference_source) : '—',
      sub: rec?.reference_id || undefined,
      icon: 'solar:link-minimalistic-2-broken',
      variant: 'success',
    },
  ],
  sections: (rec) => [
    {
      title: 'Resource Specifications',
      icon: 'solar:user-id-broken',
      fields: [
        { label: 'Resource Name', key: 'name' },
        {
          label: 'Resource Type',
          value: rec?.resource_type ? capitalizeWords(rec.resource_type) : '—',
          className: 'text-capitalize',
        },
        { label: 'Resource Code', key: 'code', type: 'code' },
        { label: 'Status', key: 'status', type: 'status' },
        {
          label: 'Capacity / day',
          value: formatCapacity(rec?.capacity_per_day),
          type: 'code',
        },
        {
          label: 'Employee',
          value: rec?.employee_name || rec?.employee?.employee_full_name || '—',
        },
        {
          label: 'Consumable',
          value: rec?.is_consumable ? 'Yes' : 'No',
          type: 'badge',
          badgeBg: rec?.is_consumable ? 'warning' : 'secondary',
        },
        {
          label: 'Reference Source',
          value: rec?.reference_source ? capitalizeWords(rec.reference_source) : '—',
        },
        { label: 'Reference ID', key: 'reference_id', type: 'code' },
        {
          label: 'Unit of Measure',
          value:
            rec?.unit_of_measure?.name ||
            rec?.unit_of_measure_name ||
            rec?.unit_of_measure ||
            '—',
        },
        {
          label: 'Default Calendar',
          value:
            rec?.default_calendar?.name ||
            rec?.default_calendar_name ||
            rec?.default_calendar ||
            '—',
        },
        {
          label: 'Home Location',
          value: rec?.home_location_ref?.name || rec?.home_location_ref || '—',
        },
        {
          label: 'Department',
          value:
            rec?.department_ref?.department_name ||
            rec?.department_ref?.name ||
            rec?.department_ref ||
            '—',
        },
        {
          label: 'Created At',
          value: rec?.created_at ? formatDateText(rec.created_at) : '—',
        },
        {
          label: 'Updated At',
          value: rec?.updated_at ? formatDateText(rec.updated_at) : '—',
        },
      ],
    },
  ],
}

export default RESOURCE_DETAIL_CONFIG
