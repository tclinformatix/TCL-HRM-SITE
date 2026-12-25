import { getCountryName } from '../utils/companyLocationApi';
import { COMPANY_LOCATION_CONFIG } from './module.config';

export function buildCompanyLocationDetailsSections(details) {
  if (!details) return [];

  const countryName = getCountryName(details.country);
  const fullAddress =
    details.full_address ||
    [
      details.address_line1,
      details.address_line2,
      details.city,
      details.state_province,
      details.postal_code,
      countryName !== '—' ? countryName : null,
    ]
      .filter(Boolean)
      .join(', ') ||
    '—';

  const addressFields = [
    {
      label: 'Email Address',
      value: details.email,
      render: (val) =>
        val ? (
          <a href={`mailto:${val}`} className="text-primary text-decoration-none">
            {val}
          </a>
        ) : (
          '—'
        ),
    },
    {
      label: 'Phone Number',
      value: details.phone,
      render: (val) =>
        val ? (
          <a href={`tel:${val}`} className="text-primary text-decoration-none font-monospace">
            {val}
          </a>
        ) : (
          '—'
        ),
    },
    { label: 'Country', value: countryName || '—' },
    { label: 'City', value: details.city || '—' },
    { label: 'State / Province', value: details.state_province || '—' },
    { label: 'Postal Code', value: details.postal_code || '—', type: 'code' },
    { label: 'Address Line 1', value: details.address_line1 || '—', xl: 12, lg: 12, md: 12, sm: 12 },
  ];

  if (details.address_line2) {
    addressFields.push({
      label: 'Address Line 2',
      value: details.address_line2,
      xl: 12,
      lg: 12,
      md: 12,
      sm: 12,
    });
  }

  addressFields.push({
    label: 'Full Address',
    value: fullAddress,
    xl: 12,
    lg: 12,
    md: 12,
    sm: 12,
  });

  return [
    {
      title: 'Location Overview',
      titleIcon: 'solar:map-point-broken',
      guideAnchor: 'company-location/detail.overview',
      fields: [
        { label: 'Location Name', value: details.name || '—' },
        { label: 'Location Code', value: details.location_code || '—', type: 'code' },
        { label: 'Short Name', value: details.short_name || '—', type: 'code' },
        {
          label: 'Location Type',
          value: details.location_type_display || details.location_type || '—',
          type: 'badge',
          badgeBg: 'info',
        },
        { label: 'Location ID Prefix', value: details.location_id_prefix || '—', type: 'code' },
        { label: 'Affiliated Company', value: details.company_name || '—' },
        {
          label: 'Status',
          value: details.is_active ? 'Active' : 'Inactive',
          type: 'status',
        },
        {
          label: 'Opening Date',
          value: details.opening_date,
          type: 'date',
        },
      ],
    },
    {
      title: 'Address & Contact Information',
      titleIcon: 'solar:phone-calling-broken',
      guideAnchor: 'company-location/detail.address',
      fields: addressFields,
    },
    {
      title: 'System & Audit Information',
      titleIcon: 'solar:history-broken',
      guideAnchor: 'company-location/detail.audit',
      fields: [
        { label: 'Created At', value: details.created_at, type: 'date' },
        { label: 'Last Updated', value: details.updated_at, type: 'date' },
      ],
    },
  ];
}

export const COMPANY_LOCATION_DETAIL_CONFIG = {
  guideId: 'company-location/detail',
  actions: COMPANY_LOCATION_CONFIG.detailsActions,
  fallbackUrl: COMPANY_LOCATION_CONFIG.basePath,
  title: (record) => record?.name || 'Company Location',
  subtitle: (record) =>
    [
      record?.company_name ? `Company: ${record.company_name}` : null,
      record?.location_code ? `Code: ${record.location_code}` : null,
    ]
      .filter(Boolean)
      .join(' | '),
  status: (record) => (record?.is_active ? 'ACTIVE' : 'INACTIVE'),
  sections: (record) => buildCompanyLocationDetailsSections(record),
};

export default COMPANY_LOCATION_DETAIL_CONFIG;
