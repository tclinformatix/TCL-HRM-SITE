import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { defineColumn, StatusBadge } from '@/core';
import { getCountryName } from '../utils/companyLocationApi';

export const useCompanyLocationTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'location_code',
        label: 'Location Code',
        isCode: true,
        copyable: true,
        minWidth: 160,
      }),
      defineColumn({
        key: 'name',
        label: 'Location Name',
        underlineOnHover: true,
        render: (value, row) => (
          <div className="d-flex flex-column" style={{ minWidth: '220px', maxWidth: '340px' }}>
            <span
              className="fw-semibold text-body-emphasis fs-13 text-primary-hover text-wrap"
              style={{ wordBreak: 'break-word', lineHeight: '1.35' }}
            >
              {value || row?.name || '—'}
            </span>
            {row?.address_line1 && (
              <span
                className="text-muted fs-11 text-wrap mt-0.5"
                style={{ wordBreak: 'break-word', lineHeight: '1.3' }}
              >
                {row.address_line1}
              </span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'short_name',
        label: 'Short Name',
        render: (value, row) => (
          <span className="font-monospace fs-12 text-body">
            {value || row?.short_name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'location_type',
        label: 'Location Type',
        render: (value, row) => {
          const typeLabel = row?.location_type_display || value || row?.location_type;
          if (!typeLabel) return <span className="text-muted fs-12">—</span>;
          return (
            <Badge bg="info" className="badge-soft-info fs-11 fw-normal px-2 py-0.5">
              {typeLabel}
            </Badge>
          );
        },
      }),
      defineColumn({
        key: 'city',
        label: 'City & Country',
        render: (_, row) => {
          const country = getCountryName(row?.country);
          const city = row?.city;
          if (!city && (!country || country === '—')) {
            return <span className="text-muted fs-12">—</span>;
          }
          return (
            <div className="d-flex flex-column" style={{ maxWidth: '180px' }}>
              <span className="fs-12 fw-medium text-body-emphasis text-truncate" title={city || ''}>
                {city || '—'}
              </span>
              {country && country !== '—' && (
                <span className="text-muted fs-11 text-truncate" title={country}>
                  {country}
                </span>
              )}
            </div>
          );
        },
      }),
      defineColumn({
        key: 'contact',
        label: 'Contact',
        render: (_, row) => {
          const phone = row?.phone;
          const email = row?.email;
          if (!phone && !email) {
            return <span className="text-muted fs-12">—</span>;
          }
          return (
            <div className="d-flex flex-column" style={{ maxWidth: '180px' }}>
              {phone && <span className="fs-12 text-body font-monospace">{phone}</span>}
              {email && <span className="text-muted fs-11 text-truncate">{email}</span>}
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
          return <StatusBadge value={active ? 'Active' : 'Inactive'} />;
        },
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanyLocationTableConfig;
