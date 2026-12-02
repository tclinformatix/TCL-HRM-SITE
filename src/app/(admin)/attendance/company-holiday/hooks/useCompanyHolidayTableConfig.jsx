import React, { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeTextMetaColumn,
} from '@/core';
import { resolveHolidayTypeMeta, formatWeekdayCsv } from '../config/form.config';

/**
 * Table Configuration Hook: Company Holiday
 * Strictly adheres to the Actions Inheritance Protocol: returns ONLY { columns }.
 */
export function useCompanyHolidayTableConfig() {
  const columns = useMemo(
    () => [
      makeTextMetaColumn({
        key: 'name',
        label: 'Holiday Name',
        underlineOnHover: true,
        width: 180,
        whiteSpace: 'normal',
        getPrimary: (record) => record?.name || '—',
        getSecondary: (record) =>
          record?.non_working_days ? formatWeekdayCsv(record.non_working_days) : undefined,
      }),
      defineColumn({
        key: 'company',
        label: 'Company',
        width: 150,
        whiteSpace: 'normal',
        render: (value) => (
          <span className="fs-13 text-body">
            {value?.name || '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'location',
        label: 'Location',
        width: 150,
        whiteSpace: 'normal',
        render: (value, record) => (
          <span className="fs-13 text-muted">
            {record?.location_info?.name || value?.name || 'All Locations'}
          </span>
        ),
      }),
      makeBadgeColumn({
        key: 'type',
        label: 'Type',
        align: 'start',
        width: 120,
        variant: (_, record) => resolveHolidayTypeMeta(record).variant,
        getValue: (record) => resolveHolidayTypeMeta(record).label,
      }),
      makeDateColumn({
        key: 'date',
        label: 'Date',
        width: 180,
        getValue: (record, val) => val ?? record?.date,
        endKey: 'end_date',
        rangeLayout: 'stacked',
        rangePrefixes: { start: '', end: 'to ' },
      }),
      defineColumn({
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
      }),
    ],
    []
  );

  return { columns };
}

export default useCompanyHolidayTableConfig;
