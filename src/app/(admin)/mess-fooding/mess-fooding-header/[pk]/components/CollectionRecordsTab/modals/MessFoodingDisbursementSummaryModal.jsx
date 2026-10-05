'use client'

import React from 'react'
import { Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import StatusBadge from '@/components/ui/StatusBadge'
import formatDate from '@/utils/formatDate'

const MessFoodingDisbursementSummaryModal = ({
  show,
  onHide,
  data = [],
  loading = false,
}) => {
  const totalAmount = data.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Disbursement Summary"
      icon="solar:chart-square-broken"
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      bodyClassName="p-0"
    >
      <div
        className="d-flex flex-column"
        style={{
          height: '520px',
          maxHeight: '70vh',
        }}
      >
        {loading ? (
          <div className="d-flex flex-column justify-content-center align-items-center flex-grow-1 p-5">
            <div className="spinner-border spinner-border-sm text-primary mb-2" role="status" />
            <span className="text-muted fs-13">Loading summary...</span>
          </div>
        ) : (
          <div
            className="table-responsive flex-grow-1"
            style={{
              overflowY: 'auto',
            }}
          >
            <Table hover className="align-middle mb-0">
              <thead
                className="table-light sticky-top"
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                }}
              >
                <tr>
                  <th className="ps-3 bg-body-tertiary">Location</th>
                  <th className="bg-body-tertiary">Date</th>
                  <th className="bg-body-tertiary">Status</th>
                  <th className="text-end pe-3 bg-body-tertiary">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.length > 0 ? (
                  data.map((item, idx) => (
                    <tr key={item.pk || idx}>
                      <td className="fw-semibold text-body ps-3">{item.mess_fooding_location || '—'}</td>
                      <td className="font-monospace text-muted">{formatDate(item.date) || '—'}</td>
                      <td>
                        <StatusBadge value={item.header_status || item.status} />
                      </td>
                      <td className="text-end fw-bold font-monospace text-danger pe-3">
                        ৳ {Number(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="text-center py-5 text-muted">
                      No disbursement summary data found.
                    </td>
                  </tr>
                )}
              </tbody>
              {data.length > 0 && (
                <tfoot
                  className="table-light fw-bold border-top sticky-bottom"
                  style={{
                    position: 'sticky',
                    bottom: 0,
                    zIndex: 2,
                  }}
                >
                  <tr>
                    <td colSpan={3} className="ps-3 bg-body-tertiary">Total Disbursed</td>
                    <td className="text-end text-danger font-monospace fs-14 pe-3 bg-body-tertiary">
                      ৳ {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </Table>
          </div>
        )}
      </div>
    </AppModal>
  )
}

export default MessFoodingDisbursementSummaryModal

