import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, formatDateText } from '@/core';
import { getRelationshipTypeConfig } from '../utils/companyRelationshipApi';

export const useCompanyRelationshipTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'from_company',
        label: 'From Company (Source)',
        underlineOnHover: true,
        render: (_, row) => {
          const name = row?.from_company_name || '—';
          const shortName = row?.from_company_short_name;
          return (
            <div
              className="d-flex align-items-center gap-1.5"
              style={{ minWidth: '180px', maxWidth: '260px' }}
            >
              <span
                className="fw-semibold text-body-emphasis fs-13 text-primary-hover text-wrap"
                style={{ wordBreak: 'break-word', lineHeight: '1.35' }}
              >
                {name}
              </span>
              {shortName && (
                <Badge
                  bg="secondary-subtle"
                  className="text-body border font-monospace fs-11 px-1.5 py-0.5"
                >
                  {shortName}
                </Badge>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'relationship_type',
        label: 'Relationship Type',
        render: (value, row) => {
          const typeKey = value || row?.relationship_type;
          const config = getRelationshipTypeConfig(typeKey);
          const displayLabel = row?.relationship_type_display || config.label || typeKey;
          return (
            <Badge
              bg={`${config.variant}-subtle`}
              className={`text-${config.variant} border border-${config.variant}-subtle fs-11 fw-normal px-2.5 py-1`}
            >
              {displayLabel}
            </Badge>
          );
        },
      }),
      defineColumn({
        key: 'to_company',
        label: 'To Company (Target)',
        render: (_, row) => {
          const name = row?.to_company_name || '—';
          const shortName = row?.to_company_short_name;
          return (
            <div
              className="d-flex align-items-center gap-1.5"
              style={{ minWidth: '180px', maxWidth: '260px' }}
            >
              <span
                className="fw-semibold text-body-emphasis fs-13 text-wrap"
                style={{ wordBreak: 'break-word', lineHeight: '1.35' }}
              >
                {name}
              </span>
              {shortName && (
                <Badge
                  bg="secondary-subtle"
                  className="text-body border font-monospace fs-11 px-1.5 py-0.5"
                >
                  {shortName}
                </Badge>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'ownership_percentage',
        label: 'Ownership %',
        align: 'center',
        render: (value, row) => {
          const pct = value ?? row?.ownership_percentage;
          if (pct === null || pct === undefined || pct === '') {
            return <span className="text-muted fs-12 font-monospace">—</span>;
          }
          const num = Number(pct);
          const isMajority = num > 50;
          return (
            <div className="d-inline-flex align-items-center gap-1 font-monospace">
              <span
                className={`fs-12 fw-semibold ${isMajority ? 'text-primary' : 'text-body-emphasis'}`}
              >
                {num.toFixed(2)}%
              </span>
              {isMajority && (
                <Badge
                  bg="primary-subtle"
                  className="text-primary border border-primary-subtle fs-10 px-1 py-0.5"
                >
                  Majority
                </Badge>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'dates',
        label: 'Effective Period',
        render: (_, row) => {
          const startDate = row?.start_date ? formatDateText(row.start_date) : null;
          const endDate = row?.end_date ? formatDateText(row.end_date) : null;
          if (!startDate && !endDate) {
            return <span className="text-muted fs-12 font-monospace">Ongoing</span>;
          }
          return (
            <div className="d-flex flex-column font-monospace fs-11" style={{ minWidth: '150px' }}>
              <span className="text-body">
                {startDate || '—'} → {endDate || 'Ongoing'}
              </span>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        render: (value, row) => {
          const active = value !== undefined ? Boolean(value) : Boolean(row?.is_active);
          return active ? (
            <span className="badge bg-success-subtle text-success border border-success-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
              <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }} />
              Active
            </span>
          ) : (
            <span className="badge bg-danger-subtle text-danger border border-danger-subtle fs-11 fw-medium px-2 py-0.5 rounded-pill d-inline-flex align-items-center gap-1">
              <span className="rounded-circle bg-danger" style={{ width: 6, height: 6 }} />
              Expired
            </span>
          );
        },
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanyRelationshipTableConfig;
