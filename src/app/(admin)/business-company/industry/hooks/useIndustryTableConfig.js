import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { IconifyIcon, useDropdownSource } from '@/core';
import { INDUSTRY_CONFIG } from '../config/module.config';
import { industryApi } from '../utils/industryApi';

export function useIndustryTableConfig() {
  const { options } = useDropdownSource('industry_type', {
    utilsApi: industryApi.getUtils,
  });

  const industryTypeMap = useMemo(() => {
    return Object.fromEntries((options || []).map((opt) => [opt.value, opt.label]));
  }, [options]);

  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Industry Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <div className="d-flex align-items-center gap-2">
            <div
              className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center text-primary flex-shrink-0"
              style={{ width: 28, height: 28 }}
            >
              <IconifyIcon icon="solar:buildings-2-broken" className="fs-16" />
            </div>
            <span className="fw-semibold text-dark fs-13">
              {value || row?.name || '—'}
            </span>
          </div>
        ),
      },
      {
        key: 'industry_type',
        label: 'Industry Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const typeKey = value ?? row?.industry_type;
          const displayLabel = row?.industry_type_display || industryTypeMap[typeKey] || typeKey || '—';
          return (
            <Badge bg="info" className="badge-soft-info border border-info border-opacity-25 fs-12 fw-medium px-2 py-1">
              {displayLabel}
            </Badge>
          );
        },
      },
      {
        key: 'description',
        label: 'Description',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const desc = value || row?.description;
          if (!desc) return <span className="text-muted fs-12">—</span>;
          return (
            <span
              className="text-muted fs-12 text-truncate d-inline-block"
              style={{ maxWidth: 420 }}
              title={desc}
            >
              {desc}
            </span>
          );
        },
      },
    ],
    [industryTypeMap]
  );

  const actions = INDUSTRY_CONFIG.listActions;

  return { columns, actions };
}

export default useIndustryTableConfig;
