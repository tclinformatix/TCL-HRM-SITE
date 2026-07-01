'use client'

import { Card, CardBody, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { formatAmount } from '@/utils/numberFormatter'

/**
 * GLPreviewPanel — shows the Dr/Cr journal lines a certify/post action WILL generate, BEFORE
 * confirming (frontend doc tier5 §components). Reused by IPC certify, RA-bill post, WIP relief
 * and POC revenue recognition. Purely presentational — the caller computes the lines.
 *
 * @param {Array} lines - [{ account, debit, credit, description }]
 * @param {string} [title]
 * @param {string} [note] - small caption (e.g. "Posts on signatory approval")
 */
const GLPreviewPanel = ({ lines = [], title = 'GL Preview', note }) => {
  const totalDr = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0)
  const totalCr = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0)
  const balanced = Math.abs(totalDr - totalCr) < 0.01

  return (
    <Card className="border border-info-subtle bg-info-subtle bg-opacity-10 mb-3">
      <CardBody className="p-2 px-3">
        <div className="d-flex align-items-center gap-2 mb-2">
          <IconifyIcon icon="solar:bill-list-broken" className="text-info fs-16" />
          <span className="fw-semibold fs-13">{title}</span>
          <span className={`badge ms-auto ${balanced ? 'bg-success' : 'bg-danger'}`}>{balanced ? 'Balanced' : 'Unbalanced'}</span>
        </div>
        {lines.length === 0 ? (
          <div className="text-muted small">No GL impact for these figures.</div>
        ) : (
          <Table size="sm" borderless className="mb-1 align-middle">
            <thead><tr className="text-muted" style={{ fontSize: '0.72rem' }}><th>Account</th><th className="text-end">Debit</th><th className="text-end">Credit</th></tr></thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td className="small">
                    <div className="fw-medium">{l.account}</div>
                    {l.description && <div className="text-muted" style={{ fontSize: '0.7rem' }}>{l.description}</div>}
                  </td>
                  <td className="text-end small">{l.debit ? formatAmount(l.debit) : ''}</td>
                  <td className="text-end small">{l.credit ? formatAmount(l.credit) : ''}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-top fw-semibold">
                <td className="small text-end">Totals</td>
                <td className="text-end small">{formatAmount(totalDr)}</td>
                <td className="text-end small">{formatAmount(totalCr)}</td>
              </tr>
            </tfoot>
          </Table>
        )}
        {note && <div className="text-muted" style={{ fontSize: '0.7rem' }}><IconifyIcon icon="solar:info-circle-broken" className="me-1" />{note}</div>}
      </CardBody>
    </Card>
  )
}

export default GLPreviewPanel
