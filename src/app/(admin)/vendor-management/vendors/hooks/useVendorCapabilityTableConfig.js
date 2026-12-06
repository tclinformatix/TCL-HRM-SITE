'use client';

import { useMemo } from 'react';
import { AppBadge, IconifyIcon } from '@/core';
import { capabilityTypeLabel } from '../utils/helper';

/**
 * Pure column schema for the Vendor Capabilities tab (`CrudSubTable`).
 * Row actions are declared on `VendorCapabilitiesTab`.
 */
export const useVendorCapabilityTableConfig = ({ canUpdate = false, onTogglePreferred } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'capability_type',
        label: 'Type',
        width: 140,
        render: (value) => (
          <AppBadge variant="primary" size="sm">
            {capabilityTypeLabel(value)}
          </AppBadge>
        ),
      },
      {
        key: 'target_label',
        label: 'Delivers',
        width: 240,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{value || record.custom_label || '—'}</div>
            {record.item_sku && (
              <div className="text-muted fs-12 font-monospace">{record.item_sku}</div>
            )}
          </div>
        ),
      },
      {
        key: 'is_preferred',
        label: 'Preferred',
        width: 90,
        align: 'center',
        render: (value, record) => (
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (canUpdate && onTogglePreferred) onTogglePreferred(record);
            }}
            style={{ cursor: canUpdate ? 'pointer' : 'default' }}
            title={value ? 'Preferred supplier' : 'Mark as preferred'}
          >
            <IconifyIcon
              icon={value ? 'solar:star-bold' : 'solar:star-broken'}
              className={`fs-18 ${value ? 'text-warning' : 'text-muted'}`}
            />
          </div>
        ),
      },
      {
        key: 'lead_time_days',
        label: 'Lead Time',
        width: 100,
        align: 'end',
        render: (value) => (value !== null && value !== undefined && value !== '' ? `${value} d` : <span className="text-muted">—</span>),
      },
      {
        key: 'price',
        label: 'Price',
        width: 130,
        align: 'end',
        render: (value, record) =>
          value !== null && value !== undefined && value !== '' ? (
            <span className="font-monospace">
              {value}
              {record.uom_symbol && (
                <span className="text-muted fs-12"> /{record.uom_symbol}</span>
              )}
            </span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'notes',
        label: 'Notes',
        width: 180,
        whiteSpace: 'normal',
        render: (value) => value || <span className="text-muted">—</span>,
      },
    ],
    [canUpdate, onTogglePreferred]
  );

  return { columns };
};

export default useVendorCapabilityTableConfig;
