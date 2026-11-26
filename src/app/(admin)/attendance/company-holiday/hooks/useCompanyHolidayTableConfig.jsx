import React, { useMemo } from 'react';
import { AppBadge, formatDate } from '@/core';
import { resolveHolidayTypeMeta, formatWeekdayCsv } from '../config/form.config';

/**
 * Table Configuration Hook: Company Holiday
 * Strictly adheres to the Actions Inheritance Protocol: returns ONLY { columns }.
 */
export function useCompanyHolidayTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Holiday Name',
        underlineOnHover: true,
        width: 180,
        whiteSpace: 'normal',
        render: (_, record) => (
          <div>
            <span className="text-body fw-medium fs-15 d-block">
              {record?.name || '—'}
            </span>
            {record?.non_working_days && (
              <p className="text-muted mb-0 fs-12">
                {formatWeekdayCsv(record.non_working_days)}
              </p>
            )}
          </div>
        ),
      },
      {
        key: 'company',
        label: 'Company',
        width: 150,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="fs-13 text-body">
            {value?.name || '—'}
          </span>
        ),
      },
      {
        key: 'location',
        label: 'Location',
        width: 150,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="fs-13 text-muted">
            {record?.location_info?.name || value?.name || 'All Locations'}
          </span>
        ),
      },
      {
        key: 'type',
        label: 'Type',
        width: 120,
        render: (_, record) => {
          const meta = resolveHolidayTypeMeta(record);
          return (
            <AppBadge variant={meta.variant} soft size="sm">
              {meta.label}
            </AppBadge>
          );
        },
      },
      {
        key: 'date',
        label: 'Date',
        width: 180,
        render: (_, record) => (
          <div className="d-flex flex-column">
            <span className="fs-13 text-body font-monospace">
              {record?.date ? formatDate(record.date) : '—'}
            </span>
            {record?.end_date && record.end_date !== record.date && (
              <span className="fs-12 text-muted font-monospace">
                to {formatDate(record.end_date)}
              </span>
            )}
          </div>
        ),
      },
      {
        key: 'description',
        label: 'Description',
        width: 250,
        render: (value) => (
          <span
            className="fs-13 text-muted text-wrap d-block"
            style={{ whiteSpace: 'normal', minWidth: '150px' }}
          >
            {value ? (value.length > 50 ? `${value.substring(0, 50)}...` : value) : '—'}
          </span>
        ),
      },
    ],
    []
  );

  return { columns };
}

export default useCompanyHolidayTableConfig;
