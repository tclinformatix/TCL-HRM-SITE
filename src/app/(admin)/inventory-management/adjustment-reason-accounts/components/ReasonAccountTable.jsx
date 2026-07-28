'use client'

import { Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { reasonVariant } from '../../stock-adjustment/hooks/useStockAdjustmentTableConfig'

/**
 * One row per reason code — mapped or not. Showing the unmapped reasons (with their
 * fallback spelled out) is the point: the alternative is a config screen that looks empty
 * while adjustments quietly post to the item category account.
 */
const ReasonAccountTable = ({ rows = [], canUpdate = false, onEdit, onRemove }) => (
  <div className="table-responsive">
    <Table className="align-middle mb-0" hover>
      <thead className="table-light">
        <tr>
          <th style={{ minWidth: 200 }}>Reason</th>
          <th style={{ minWidth: 260 }}>Gain / Loss Account</th>
          <th className="text-center" style={{ minWidth: 100 }}>Status</th>
          <th className="text-end" style={{ minWidth: 150 }}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.reason_code}>
            <td>
              <Badge bg={reasonVariant(row.reason_code)} className="fw-semibold">
                {row.reason_code_display}
              </Badge>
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
                <Badge bg={row.is_active ? 'success' : 'secondary'} className="fw-semibold">
                  {row.is_active ? 'Active' : 'Inactive'}
                </Badge>
              ) : (
                <span className="text-muted">—</span>
              )}
            </td>
            <td className="text-end">
              {canUpdate && (
                <div className="d-inline-flex gap-1">
                  <AppButton
                    size="sm"
                    variant={row.id ? 'soft-info' : 'soft-primary'}
                    onClick={() => onEdit(row)}
                    className="d-inline-flex align-items-center gap-1"
                  >
                    <IconifyIcon
                      icon={row.id ? 'solar:pen-broken' : 'solar:add-circle-broken'}
                      className="fs-14"
                    />
                    {row.id ? 'Edit' : 'Map'}
                  </AppButton>
                  {row.id && (
                    <AppButton
                      size="sm"
                      variant="soft-danger"
                      onClick={() => onRemove(row)}
                      className="d-inline-flex align-items-center"
                      title="Remove mapping (reverts to the item category account)"
                    >
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                    </AppButton>
                  )}
                </div>
              )}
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
)

export default ReasonAccountTable
