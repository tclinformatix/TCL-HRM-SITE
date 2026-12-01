'use client'

import React, { useEffect, useState } from 'react'
import { Alert, Col, Row, Table } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatusBadge from '@/components/ui/StatusBadge'
import { showToast } from '@/utils/toast'
import { messFoodingManagementApi } from '../utils/messFoodingManagementApi'

const ACTIONS = {
  submit: {
    title: 'Bulk Submit Mess Fooding Headers',
    resultTitle: 'Bulk Submit Results',
    icon: 'solar:upload-square-broken',
    variant: 'primary',
    confirmLabel: 'Submit',
    doneLabel: 'submitted',
    note:
      'Submitted headers can no longer be edited, and everyone who can finalize them is notified. ' +
      'A header with no collection entries cannot be submitted.',
    run: messFoodingManagementApi.bulkSubmit,
  },
  finalize: {
    title: 'Bulk Finalize Mess Fooding Headers',
    resultTitle: 'Bulk Finalize Results',
    icon: 'solar:check-circle-broken',
    variant: 'success',
    confirmLabel: 'Finalize',
    doneLabel: 'finalized',
    note:
      'Finalized headers are locked, and their collection amounts are charged in the next payroll ' +
      'run for the pay period. This cannot be undone from here.',
    run: messFoodingManagementApi.bulkFinalize,
  },
}

const money = (value) =>
  Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/**
 * Confirm, then report, a bulk submit or finalize.
 *
 * The confirm step lists exactly the headers that will be acted on — the rows that are
 * selected *and* eligible for this action — so what the user agrees to is what is sent.
 * The backend runs each header on its own, so the result step lists per header what happened.
 */
const BulkHeaderActionModal = ({ show, onHide, action = 'submit', rows = [], companyId, onDone }) => {
  const config = ACTIONS[action] || ACTIONS.submit
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (show) {
      setSubmitting(false)
      setResult(null)
    }
  }, [show, action])

  const handleConfirm = async () => {
    const ids = rows.map((row) => row.pk ?? row.id).filter(Boolean)
    if (!ids.length) return

    setSubmitting(true)
    try {
      const res = await config.run({ companyId, ids })
      setResult(res)
      if (res?.failed_count) {
        showToast(res.message || `Some headers could not be ${config.doneLabel}.`, 'warning')
      } else {
        showToast(res?.message || `Headers ${config.doneLabel}.`, 'success')
      }
      onDone?.()
    } catch (err) {
      showToast(err.message || `Failed to ${action} the selected headers.`, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  if (result) {
    const items = result.results || []
    return (
      <AppModal
        show={show}
        onHide={onHide}
        title={config.resultTitle}
        size="lg"
        showSubmit={false}
        cancelLabel="Close"
      >
        <Row className="g-2 mb-3">
          <Col sm={6}>
            <div className="p-3 bg-success-subtle border border-success-subtle rounded d-flex align-items-center justify-content-between">
              <div className="text-success fw-semibold fs-13">Successful</div>
              <h3 className="mb-0 text-success fw-bold">{result.success_count ?? 0}</h3>
            </div>
          </Col>
          <Col sm={6}>
            <div className="p-3 bg-danger-subtle border border-danger-subtle rounded d-flex align-items-center justify-content-between">
              <div className="text-danger fw-semibold fs-13">Failed</div>
              <h3 className="mb-0 text-danger fw-bold">{result.failed_count ?? 0}</h3>
            </div>
          </Col>
        </Row>

        <div className="table-responsive border rounded" style={{ maxHeight: 320 }}>
          <Table hover size="sm" className="mb-0 align-middle">
            <thead className="bg-body-tertiary sticky-top">
              <tr>
                <th style={{ width: 40 }}>#</th>
                <th>Location</th>
                <th>Pay Period</th>
                <th style={{ width: 120 }}>Result</th>
                <th>Message</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id ?? idx}>
                  <td>{idx + 1}</td>
                  <td className="fw-semibold">{item.location || '—'}</td>
                  <td>{item.pay_period || '—'}</td>
                  <td>
                    <StatusBadge value={item.success ? item.status || 'Success' : 'Failed'} />
                  </td>
                  <td className="fs-12 text-muted">{item.message}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </AppModal>
    )
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          <IconifyIcon icon={config.icon} className={`fs-20 text-${config.variant}`} />
          <span>{config.title}</span>
        </div>
      }
      size="lg"
      onSubmit={handleConfirm}
      submitLabel={`${config.confirmLabel} ${rows.length} Header${rows.length === 1 ? '' : 's'}`}
      submitVariant={config.variant}
      submitIcon={config.icon}
      submitting={submitting}
      submitDisabled={!rows.length}
    >
      <p className="mb-2">
        Are you sure you want to {action} the following{' '}
        <strong>{rows.length}</strong> mess fooding header{rows.length === 1 ? '' : 's'}?
      </p>
      <Alert variant={action === 'finalize' ? 'warning' : 'info'} className="py-2 fs-13">
        {config.note}
      </Alert>

      <div className="table-responsive border rounded" style={{ maxHeight: 320 }}>
        <Table hover size="sm" className="mb-0 align-middle">
          <thead className="bg-body-tertiary sticky-top">
            <tr>
              <th style={{ width: 40 }}>#</th>
              <th>Location</th>
              <th>Pay Period</th>
              <th className="text-end">Disbursed</th>
              <th className="text-end">Payroll Due</th>
              <th style={{ width: 110 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={row.pk ?? row.id ?? idx}>
                <td>{idx + 1}</td>
                <td className="fw-semibold">{row.mess_fooding_location || '—'}</td>
                <td>{row.pay_period_name || '—'}</td>
                <td className="text-end">{money(row.total_disbursed)}</td>
                <td className="text-end">{money(row.total_collectable)}</td>
                <td>
                  <StatusBadge value={row.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
    </AppModal>
  )
}

export default BulkHeaderActionModal
