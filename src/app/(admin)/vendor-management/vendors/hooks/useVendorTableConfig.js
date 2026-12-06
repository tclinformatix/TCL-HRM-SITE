'use client';

import { useMemo } from 'react';
import { AppBadge, makeCodeColumn, makeStatusColumn } from '@/core';
import { CapsuleList } from '../components/Capsules';

/**
 * Pure column schema for the Vendors list (`CrudListPage`).
 * Actions are declared on the page so column hooks stay pure.
 */
export const useVendorTableConfig = () => {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'vendor_code',
        label: 'Code',
        width: 120,
        copyable: true,
      }),
      {
        key: 'vendor_name',
        label: 'Vendor',
        width: 240,
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark d-flex align-items-center gap-1 flex-wrap">
              <span>{value}</span>
              {record.is_local_shop && (
                <AppBadge variant="info" size="sm">
                  Local shop
                </AppBadge>
              )}
            </div>
            {(record.email || record.contact_no) && (
              <div className="text-muted fs-12">{record.email || record.contact_no}</div>
            )}
          </div>
        ),
      },
      {
        key: 'type_codes',
        label: 'Types',
        width: 220,
        render: (value) => (
          <CapsuleList
            items={(value || []).map((code) => ({ key: code, label: code }))}
            variant="info"
          />
        ),
      },
      {
        key: 'country',
        label: 'Country',
        width: 120,
        render: (value) => value || <span className="text-muted">—</span>,
      },
      {
        key: 'is_a_foreign_supplier',
        label: 'Origin',
        width: 100,
        align: 'center',
        render: (value) =>
          value ? (
            <AppBadge variant="warning" size="sm">
              Foreign
            </AppBadge>
          ) : (
            <AppBadge variant="secondary" size="sm">
              Local
            </AppBadge>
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

export default useVendorTableConfig;
