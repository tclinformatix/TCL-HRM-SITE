import Link from 'next/link';
import { Badge } from 'react-bootstrap';
import { COMPANY_RELATIONSHIP_CONFIG } from './module.config';
import { getRelationshipTypeConfig } from '../utils/companyRelationshipApi';

export function buildCompanyRelationshipDetailsSections(details) {
  if (!details) return [];

  const relConfig = getRelationshipTypeConfig(details.relationship_type);
  const typeLabel =
    details.relationship_type_display || relConfig?.label || details.relationship_type || '—';
  const ownershipPct =
    details.ownership_percentage !== null && details.ownership_percentage !== undefined
      ? Number(details.ownership_percentage)
      : null;

  return [
    {
      title: 'Relationship Specifications',
      titleIcon: 'solar:link-round-angle-broken',
      guideAnchor: 'company-relationship/detail.specs',
      fields: [
        {
          label: 'Source Company',
          value: details.from_company_name,
          render: (name, record) => (
            <Link
              href={`/business-company/company/${record.from_company}`}
              className="text-primary text-decoration-none fw-semibold"
            >
              {name || '—'}
            </Link>
          ),
        },
        {
          label: 'Target Company',
          value: details.to_company_name,
          render: (name, record) => (
            <Link
              href={`/business-company/company/${record.to_company}`}
              className="text-primary text-decoration-none fw-semibold"
            >
              {name || '—'}
            </Link>
          ),
        },
        {
          label: 'Relationship Type',
          value: typeLabel,
          render: () => (
            <Badge
              bg={`${relConfig?.variant || 'primary'}-subtle`}
              className={`text-${relConfig?.variant || 'primary'} border border-${
                relConfig?.variant || 'primary'
              }-subtle fs-12 px-2.5 py-1`}
            >
              {typeLabel}
            </Badge>
          ),
        },
        {
          label: 'Ownership Percentage',
          value: ownershipPct,
          render: (pct) =>
            pct !== null ? (
              <span className="font-monospace fs-13 fw-semibold text-body-emphasis">
                {pct.toFixed(2)}%
                {pct > 50 && (
                  <Badge
                    bg="primary-subtle"
                    className="text-primary border border-primary-subtle ms-2 fs-11"
                  >
                    Majority Ownership
                  </Badge>
                )}
              </span>
            ) : (
              '—'
            ),
        },
        { label: 'Start Date', value: details.start_date, type: 'date' },
        {
          label: 'End Date',
          value: details.end_date,
          type: details.end_date ? 'date' : undefined,
          render: details.end_date ? undefined : () => 'Ongoing (No Expiry)',
        },
        {
          label: 'Validity Status',
          value: details.is_active ? 'Active Relationship' : 'Expired Relationship',
          type: 'status',
          status: details.is_active ? 'ACTIVE' : 'EXPIRED',
        },
        {
          label: 'Notes / Terms',
          value: details.description || 'No additional notes provided.',
          type: 'textBlock',
          xl: 12,
          lg: 12,
          md: 12,
          sm: 12,
        },
        { label: 'Created At', value: details.created_at, type: 'date' },
        { label: 'Last Updated', value: details.updated_at, type: 'date' },
      ],
    },
  ];
}

export const COMPANY_RELATIONSHIP_DETAIL_CONFIG = {
  guideId: 'company-relationship/detail',
  actions: COMPANY_RELATIONSHIP_CONFIG.detailsActions,
  fallbackUrl: COMPANY_RELATIONSHIP_CONFIG.basePath,
  title: (record) =>
    `${record?.from_company_name || 'Source Company'} → ${record?.to_company_name || 'Target Company'}`,
  subtitle: (record) => {
    const relConfig = getRelationshipTypeConfig(record?.relationship_type);
    const label =
      record?.relationship_type_display || relConfig?.label || record?.relationship_type || '';
    return `Corporate Relationship: ${label}`;
  },
  status: (record) => (record?.is_active ? 'Active' : 'Inactive'),
  sections: (record) => buildCompanyRelationshipDetailsSections(record),
};

export default COMPANY_RELATIONSHIP_DETAIL_CONFIG;
