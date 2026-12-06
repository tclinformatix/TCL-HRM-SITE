'use client';

import { Table } from 'react-bootstrap';
import { AppBadge, AppButton, IconifyIcon, StatusBadge } from '@/core';
import { reasonVariant } from '../../stock-adjustment/hooks/useStockAdjustmentTableConfig';

/**
 * One row per reason code — mapped or not. Unmapped reasons display their fallback
 * to the item category adjustment account.
 */
const ReasonAccountTable = ({ rows = [], canUpdate = false, canDelete = false, onEdit, onRemove }) => (
  <div className="table-responsive">
    <Table className="align-middle mb-0" hover>
      <thead className="table-light">
        <tr>
          <th style={{ minWidth: 200 }}>Reason</th>
          <th style={{ minWidth: 260 }}>Gain / Loss Account</th>
          <th className="text-center" style={{ minWidth: 100 }}>
            Status
          </th>
          <th className="text-end" style={{ minWidth: 150 }}>
            Actions
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.reason_code}>
            <td>
              <AppBadge variant={reasonVariant(row.reason_code)} size="sm">
                {row.reason_code_display}
              </AppBadge>
            </td>
            <td>
              {row.gl_account ? (
                <span className="font-monospace fs-13 text-dark fw-semibold">
                  {row.gl_account_code} — {row.gl_account_name}
                </span>
              ) : (
                <span className="fs-12 text-muted fst-italic">
                  Not mapped — uses the item category adjustment account
                </span>
              )}
            </td>
            <td className="text-center">
              {row.gl_account ? (
                <StatusBadge value={row.is_active ? 'Active' : 'Inactive'} />
              ) : (
                <span className="text-muted">—</span>
              )}
            </td>
            <td className="text-end">
              <div className="d-inline-flex gap-1">
                {canUpdate && (
                  <AppButton
                    size="sm"
                    variant={row.id ? 'soft-info' : 'soft-primary'}
                    onClick={() => onEdit?.(row)}
                    className="d-inline-flex align-items-center gap-1"
                  >
                    <IconifyIcon
                      icon={row.id ? 'solar:pen-broken' : 'solar:add-circle-broken'}
                      className="fs-14"
                    />
                    {row.id ? 'Edit' : 'Map'}
                  </AppButton>
                )}
                {canDelete && row.id && (
                  <AppButton
                    size="sm"
                    variant="soft-danger"
                    onClick={() => onRemove?.(row)}
                    className="d-inline-flex align-items-center"
                    title="Remove mapping (reverts to the item category account)"
                  >
                    <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                  </AppButton>
                )}
              </div>
            </td>
          </tr>
        ))}
        {rows.length === 0 && (
          <tr>
            <td colSpan={4} className="text-center text-muted py-4">
              No reason codes available.
            </td>
          </tr>
        )}
      </tbody>
    </Table>
  </div>
);

export default ReasonAccountTable;
