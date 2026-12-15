'use client';

import { useMemo } from 'react';
import { AppBadge, defineColumn } from '@/core';

/** Renders `label: value` using the attribute schema echoed back by the API. */
const renderValues = (record) => {
  const values = record?.values || {};
  const attrs = record?.attributes || [];
  const keys = Object.keys(values);
  if (!keys.length) return <span className="text-muted">—</span>;

  const labelFor = (key) => attrs.find((a) => a.key === key)?.label || key;

  return (
    <div className="d-flex flex-column gap-1">
      {keys.map((k) => {
        const v = values[k];
        return (
          <div key={k} className="fs-12">
            <span className="text-muted">{labelFor(k)}: </span>
            <span className="text-dark fw-semibold">
              {Array.isArray(v) ? v.join(', ') : String(v)}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Pure column schema for the Vendor Types tab (`CrudSubTable`).
 */
export const useVendorTypeAssignmentTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'vendor_type_code',
        label: 'Type',
        width: 220,
        render: (value, record) => (
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <AppBadge variant="info" size="sm" className="font-monospace">
              {value}
            </AppBadge>
            <span className="fw-semibold text-dark">{record.vendor_type_name}</span>
          </div>
        ),
      }),
      defineColumn({
        key: 'values',
        label: 'Attributes',
        whiteSpace: 'normal',
        render: (_value, record) => renderValues(record),
      }),
    ],
    []
  );

  return { columns };
};

export default useVendorTypeAssignmentTableConfig;
