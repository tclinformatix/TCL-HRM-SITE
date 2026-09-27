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
    <div className="gl-preview-container mb-4">
      <Card className="border-0 shadow-sm overflow-hidden gl-preview-card">
        <CardBody className="p-3">
          <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-2 gl-preview-header">
            <div className="d-flex align-items-center gap-2">
              <div className="d-flex align-items-center justify-content-center bg-primary-subtle text-primary rounded-circle gl-preview-icon-wrapper">
                <IconifyIcon icon="solar:bill-list-bold-duotone" className="fs-16" />
              </div>
              <span className="fw-semibold text-dark fs-14 m-0">{title}</span>
            </div>
            <div>
              {balanced ? (
                <span className="badge d-inline-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill fs-11 fw-medium gl-badge-balanced">
                  <span className="rounded-circle d-inline-block bg-success gl-dot-pulse" />
                  Balanced
                </span>
              ) : (
                <span className="badge d-inline-flex align-items-center gap-1.5 px-3 py-1.5 rounded-pill fs-11 fw-medium gl-badge-unbalanced">
                  <span className="rounded-circle d-inline-block bg-danger gl-dot-static" />
                  Unbalanced
                </span>
              )}
            </div>
          </div>

          {lines.length === 0 ? (
            <div className="text-center py-4 text-muted small">
              <IconifyIcon icon="solar:notes-broken" className="fs-24 text-muted opacity-50 mb-2" />
              <div>No GL impact for these figures.</div>
            </div>
          ) : (
            <div className="table-responsive">
              <Table
                size="sm"
                borderless
                className="mb-0 align-middle gl-preview-table"
              >
                <colgroup>
                  <col style={{
                    width: '50%'
                  }} />
                  <col style={{
                    width: '25%'
                  }} />
                  <col style={{
                    width: '25%'
                  }} />
                </colgroup>
                <thead>
                  <tr className="text-muted text-uppercase fw-semibold gl-table-header-row">
                    <th className="ps-0 pb-2">Account</th>
                    <th className="text-end pe-0 pb-2">Debit</th>
                    <th className="text-end pe-0 pb-2">Credit</th>
                  </tr>
                </thead>
                <tbody className="gl-table-body">
                  {lines.map((l, i) => (
                    <tr key={i} className="hover-highlight gl-table-row">
                      <td className="py-2 ps-0">
                        <div className="fw-semibold text-dark fs-13">{l.account}</div>
                        {l.description && (
                          <div className="text-muted fs-11 mt-0.5">{l.description}</div>
                        )}
                      </td>
                      <td className="text-end py-2 pe-0 font-monospace text-dark fs-12 fw-medium">
                        {l.debit ? formatAmount(l.debit) : <span className="text-muted opacity-30">—</span>}
                      </td>
                      <td className="text-end py-2 pe-0 font-monospace text-dark fs-12 fw-medium">
                        {l.credit ? formatAmount(l.credit) : <span className="text-muted opacity-30">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="fw-semibold gl-tfoot-row">
                    <td className="text-end pe-3 ps-0 pt-3 pb-2 text-muted fs-12">Totals</td>
                    <td className="text-end pe-0 pt-3 font-monospace text-primary fs-13 fw-bold">
                      {formatAmount(totalDr)}
                    </td>
                    <td className="text-end pe-0 pt-3 font-monospace text-primary fs-13 fw-bold">
                      {formatAmount(totalCr)}
                    </td>
                  </tr>
                </tfoot>
              </Table>
            </div>
          )}

          {note && (
            <div className="d-flex align-items-center gap-1.5 text-muted mt-2 pt-2 border-top gl-preview-footer">
              <IconifyIcon icon="solar:info-circle-broken" className="fs-12 text-primary opacity-80" />
              <span>{note}</span>
            </div>
          )}
        </CardBody>
      </Card>
      <style>{`
        @keyframes glPulse {
          0% { transform: scale(0.9); opacity: 0.6; }
          50% { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.6; }
        }
        .gl-preview-container .gl-preview-card {
          border-radius: 12px;
          background: linear-gradient(145deg, #ffffff, #fcfdfe);
          border: 1px solid rgba(226, 232, 240, 0.8);
        }
        .gl-preview-container .gl-preview-header {
          border-color: #f1f5f9;
        }
        .gl-preview-container .gl-preview-icon-wrapper {
          width: 28px;
          height: 28px;
        }
        .gl-preview-container .gl-badge-balanced {
          background-color: #ecfdf5;
          color: #059669;
          border: 1px solid #a7f3d0;
        }
        .gl-preview-container .gl-badge-unbalanced {
          background-color: #fef2f2;
          color: #dc2626;
          border: 1px solid #fca5a5;
        }
        .gl-preview-container .gl-dot-pulse {
          width: 6px;
          height: 6px;
          animation: glPulse 2s infinite;
        }
        .gl-preview-container .gl-dot-static {
          width: 6px;
          height: 6px;
        }
        .gl-preview-container .gl-preview-table {
          table-layout: fixed;
          width: 100%;
        }
        .gl-preview-container .gl-table-header-row {
          font-size: 0.68rem;
          letter-spacing: 0.05em;
          border-bottom: 1px solid #f1f5f9;
        }
        .gl-preview-container .gl-table-body {
          border-bottom: 1px solid #f1f5f9;
        }
        .gl-preview-container .gl-table-row {
          border-bottom: 1px solid #f8fafc;
        }
        .gl-preview-container .gl-tfoot-row {
          border-top: 1px solid #cbd5e1;
        }
        .gl-preview-container .gl-preview-footer {
          font-size: 0.72rem;
          border-color: #f1f5f9;
        }
        .gl-preview-container .hover-highlight:hover {
          background-color: #f8fafc;
        }

        /* Every colour above is a literal light value, so the whole panel stayed a
           white slab on a dark page — with the ledger figures washed out to the point
           of being unreadable. Restate them against the dark surface. */
        [data-bs-theme="dark"] .gl-preview-container .gl-preview-card {
          background: linear-gradient(145deg, #1c252e, #232d38);
          border-color: #2e3a47;
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-preview-header {
          border-color: #2e3a47;
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-badge-balanced {
          background-color: rgba(16, 185, 129, 0.16);
          color: #6ee7b7;
          border-color: rgba(110, 231, 183, 0.35);
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-badge-unbalanced {
          background-color: rgba(220, 38, 38, 0.16);
          color: #fca5a5;
          border-color: rgba(252, 165, 165, 0.35);
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-table-header-row,
        [data-bs-theme="dark"] .gl-preview-container .gl-table-body {
          border-bottom-color: #2e3a47;
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-table-row {
          border-bottom-color: #29333d;
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-tfoot-row {
          border-top-color: #3b4754;
        }
        [data-bs-theme="dark"] .gl-preview-container .gl-preview-footer {
          border-color: #2e3a47;
        }
        [data-bs-theme="dark"] .gl-preview-container .hover-highlight:hover {
          background-color: #29333d;
        }
      `}</style>
    </div>
  )
}

export default GLPreviewPanel
