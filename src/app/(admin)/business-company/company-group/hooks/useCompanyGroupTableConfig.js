import { useMemo } from 'react';
import { IconifyIcon, formatDateText } from '@/core';
import { safeHref } from '@/utils/safeNavigation';
import { getCountryName } from '../utils/companyGroupApi';
import { COMPANY_GROUP_CONFIG } from '../config/module.config';

export function useCompanyGroupTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Group Name',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <span className="fw-semibold text-dark fs-13">
            {value || row?.name || '—'}
          </span>
        ),
      },
      {
        key: 'headquarters',
        label: 'Headquarters',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const city = row?.headquarters_city;
          const countryName = getCountryName(row?.headquarters_country);
          if (!city && (!row?.headquarters_country || countryName === '—')) {
            return <span className="text-muted fs-12">—</span>;
          }
          const text = [city, countryName !== '—' ? countryName : null].filter(Boolean).join(', ');
          return <span className="text-dark fs-13">{text}</span>;
        },
      },
      {
        key: 'website',
        label: 'Website',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const url = value || row?.website;
          if (!url) return <span className="text-muted fs-12">—</span>;
          const formattedUrl = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
          return (
            <a
              href={safeHref(formattedUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary fs-12 d-inline-flex align-items-center gap-1 text-decoration-none"
              onClick={(e) => e.stopPropagation()}
            >
              <span>{url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
              <IconifyIcon icon="solar:arrow-right-up-linear" className="fs-12" />
            </a>
          );
        },
      },
      {
        key: 'created_at',
        label: 'Created At',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const date = value || row?.created_at;
          return (
            <span className="text-muted fs-12 font-monospace">
              {date ? formatDateText(date) : '—'}
            </span>
          );
        },
      },
    ],
    []
  );

  const actions = COMPANY_GROUP_CONFIG.listActions;

  return { columns, actions };
}

export default useCompanyGroupTableConfig;
