import { useMemo } from 'react';
import {
  IconifyIcon,
  defineColumn,
  makeBadgeColumn,
  useDropdownSource,
} from '@/core';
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
      defineColumn({
        key: 'name',
        label: 'Industry Name',
        render: (value, row) => (
          <div className="d-flex align-items-center gap-2">
            <div
              className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center text-primary flex-shrink-0"
              style={{ width: 28, height: 28 }}
            >
              <IconifyIcon icon="solar:buildings-2-broken" className="fs-16" />
            </div>
            <span className="fw-semibold text-body-emphasis fs-13">
              {value || row?.name || '—'}
            </span>
          </div>
        ),
      }),
      makeBadgeColumn({
        key: 'industry_type',
        label: 'Industry Type',
        align: 'start',
        variant: 'info',
        size: 'md',
        displayKey: 'industry_type_display',
        labelMap: industryTypeMap,
      }),
      defineColumn({
        key: 'description',
        label: 'Description',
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
      }),
    ],
    [industryTypeMap]
  );

  return { columns };
}

export default useIndustryTableConfig;
