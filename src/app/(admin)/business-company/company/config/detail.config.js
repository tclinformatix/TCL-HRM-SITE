import { Badge } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import { safeHref } from '@/utils/safeNavigation';
import { getCountryName } from '../utils/companyApi';
import { COMPANY_CONFIG } from './module.config';

export function buildCompanyDetailsSections(details) {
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

  const formattedWebsite = details.website
    ? details.website.startsWith('http://') || details.website.startsWith('https://')
      ? details.website
      : `https://${details.website}`
    : null;

  return [
    {
      title: 'Company Overview',
      titleIcon: 'solar:buildings-broken',
      guideAnchor: 'company/detail.overview',
      fields: [
        { label: 'Company Name', value: details.name || '—' },
        { label: 'Legal Name', value: details.legal_name || '—' },
        { label: 'Trading Name', value: details.trading_name || '—' },
        { label: 'Short Name', value: details.short_name || '—', type: 'code' },
        { label: 'Employee Prefix', value: details.employee_id_prefix || '—', type: 'code' },
        {
          label: 'Company Type',
          value: details.company_type_display || details.company_type || '—',
        },
        { label: 'Company Group', value: details.company_group_name || '—' },
        {
          label: 'Role in Group',
          value: details.is_parent_company
            ? 'Parent / Holding Company'
            : details.is_sister_concern
            ? 'Sister Concern'
            : 'Independent Entity',
          type: 'badge',
          badgeBg: details.is_parent_company
            ? 'primary'
            : details.is_sister_concern
            ? 'info'
            : 'secondary',
        },
        {
          label: 'Status',
          value: details.status,
          statusDisplay: details.status_display,
          type: 'status',
        },
        { label: 'Registration Number', value: details.registration_number || '—', type: 'code' },
        { label: 'Tax ID / TIN / BIN', value: details.tax_id || '—', type: 'code' },
        { label: 'Founded Date', value: details.founded_date, type: 'date' },
        {
          label: 'Associated Industries',
          value: details.industries_names,
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
          render: (names) =>
            Array.isArray(names) && names.length > 0 ? (
              <div className="d-flex flex-wrap gap-1.5">
                {names.map((indName, idx) => (
                  <Badge
                    key={idx}
                    bg="secondary"
                    className="badge-soft-secondary font-monospace fs-11 fw-normal"
                  >
                    {indName}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-muted fs-12">—</span>
            ),
        },
      ],
    },
    {
      title: 'Contact & Location Information',
      titleIcon: 'solar:phone-calling-broken',
      guideAnchor: 'company/detail.contact',
      fields: [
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
        {
          label: 'Official Website',
          value: formattedWebsite,
          render: (href) =>
            href ? (
              <a
                href={safeHref(href)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary d-inline-flex align-items-center gap-1 text-decoration-none"
              >
                <span>{details.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
              </a>
            ) : (
              '—'
            ),
        },
        { label: 'Country', value: countryName || '—' },
        { label: 'City', value: details.city || '—' },
        { label: 'State / Province', value: details.state_province || '—' },
        { label: 'Postal Code', value: details.postal_code || '—', type: 'code' },
        { label: 'Full Address', value: fullAddress, xl: 12, lg: 12, md: 12, sm: 12 },
      ],
    },
    {
      title: 'Corporate Profile & Statements',
      titleIcon: 'solar:document-text-broken',
      guideAnchor: 'company/detail.profile',
      fields: [
        {
          label: 'Tagline',
          value: details.tag_line || 'No tagline recorded',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Company Description',
          value: details.description || 'No description recorded',
          type: 'textBlock',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        {
          label: 'Mission Statement',
          value: details.mission_statement || 'No mission statement recorded',
          type: 'textBlock',
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
        {
          label: 'Vision Statement',
          value: details.vision_statement || 'No vision statement recorded',
          type: 'textBlock',
          xl: 6,
          lg: 6,
          md: 12,
          sm: 12,
        },
      ],
    },
  ];
}

export const COMPANY_DETAIL_CONFIG = {
  guideId: 'company/detail',
  actions: COMPANY_CONFIG.detailsActions,
  fallbackUrl: COMPANY_CONFIG.basePath,
  title: (record) => record?.name || 'Company Details',
  subtitle: (record) =>
    `${record?.employee_id_prefix ? `Employee ID prefix: ${record.employee_id_prefix} | ` : ''}Registration: ${record?.registration_number || '—'}`,
  status: (record) => record?.status,
  statusDisplay: (record) => record?.status_display,
  sections: (record) => buildCompanyDetailsSections(record),
};

export default COMPANY_DETAIL_CONFIG;
