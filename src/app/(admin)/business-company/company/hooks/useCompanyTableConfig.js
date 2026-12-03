import { useMemo } from 'react';
import { defineColumn, makeDateColumn, StatusBadge } from '@/core';
import { getCountryName } from '../utils/companyApi';

export const useCompanyTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'name',
        label: 'Company Name',
        underlineOnHover: true,
        render: (value, row) => (
          <span className="fw-semibold text-body-emphasis fs-13">
            {value || row?.name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'company_type',
        label: 'Company Type',
        render: (value, row) => (
          <span className="text-body fs-13">
            {row?.company_type_display || value || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'company_group_name',
        label: 'Company Group',
        render: (value, row) => (
          <span className="text-body fs-13">
            {value || row?.company_group_name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'location',
        label: 'Location',
        render: (_, row) => {
          const city = row?.city;
          const countryName = getCountryName(row?.country);
          if (!city && (!row?.country || countryName === '—')) {
            return <span className="text-muted fs-12">—</span>;
          }
          const text = [city, countryName !== '—' ? countryName : null]
            .filter(Boolean)
            .join(', ');
          return <span className="text-body fs-13">{text}</span>;
        },
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created At',
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        render: (value, row) => (
          <StatusBadge
            value={value || row?.status}
            status_display={row?.status_display}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
};

export default useCompanyTableConfig;
