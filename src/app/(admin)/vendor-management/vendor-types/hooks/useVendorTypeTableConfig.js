'use client';

import { useMemo } from 'react';
import {
  AppBadge,
  makeCodeColumn,
  makeStatusColumn,
} from '@/core';

/**
 * Pure column schema for the per-type dynamic attribute list (rendered in CrudSubTable).
 */
export const useVendorTypeAttributeTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'key',
        label: 'Key',
        width: 150,
        render: (v) => <code>{v}</code>,
      },
      {
        key: 'label',
        label: 'Label',
        width: 160,
      },
      {
        key: 'data_type',
        label: 'Type',
        width: 120,
        render: (v) => <span className="fs-12 fw-medium">{v}</span>,
      },
      {
        key: 'is_required',
        label: 'Required',
        width: 95,
        align: 'center',
        render: (v) =>
          v ? (
            <AppBadge variant="warning" size="sm">
              Required
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'options',
        label: 'Options',
        whiteSpace: 'normal',
        render: (v) =>
          Array.isArray(v) && v.length > 0 ? (
            <span className="fs-12">{v.join(', ')}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
    ],
    []
  );

  return { columns };
};

/**
 * Pure column schema for the Vendor Types list (`CrudListPage`).
 * Actions are declared on the page via `CrudListPage` so column hooks stay pure.
 */
export const useVendorTypeTableConfig = () => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        width: 170,
        copyable: true,
      }),
      {
        key: 'name',
        label: 'Name',
        width: 220,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value}</div>
            {record.description && (
              <div className="text-muted fs-12">{record.description}</div>
            )}
          </div>
        ),
      },
      {
        key: 'attribute_count',
        label: 'Attributes',
        width: 100,
        align: 'center',
        render: (value) => (
          <AppBadge variant="secondary" size="sm" className="font-monospace">
            {value ?? 0}
          </AppBadge>
        ),
      },
      {
        key: 'is_system',
        label: 'System',
        width: 95,
        align: 'center',
        render: (value) =>
          value ? (
            <AppBadge variant="info" size="sm">
              System
            </AppBadge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        width: 100,
      }),
    ],
    []
  );

  return { columns };
};

export default useVendorTypeTableConfig;
