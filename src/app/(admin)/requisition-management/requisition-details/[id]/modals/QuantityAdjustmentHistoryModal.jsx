'use client'

import { useEffect, useState } from 'react'
import { Modal, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { fmtDate } from '../../../requisition-list/utils/helper'

const qty = (v) => (v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 3 }))

/** Every quantity change signatories made on this requisition, oldest first. */
const QuantityAdjustmentHistoryModal = ({ show, onHide, fetchData }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    let active = true
    setLoading(true)
    setError('')
    fetchData()
      .then((data) => active && setRows(Array.isArray(data) ? data : []))
      .catch((err) => active && setError(err?.message || 'Failed to load quantity adjustments.'))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [show, fetchData])

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:history-broken" className="text-primary" />
          Quantity Adjustments
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}
        {loading ? (
          <div className="text-muted small">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-muted small">No quantities have been adjusted.</div>
        ) : (
          <Table bordered size="sm" className="align-middle fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: 50 }}>#</th>
                <th>Item</th>
                <th className="text-end">Requested</th>
                <th className="text-end">From → To</th>
                <th>Reason</th>
                <th>Adjusted By</th>
                <th className="text-center" style={{ width: 70 }}>Round</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-monospace text-muted">{r.line_no}</td>
                  <td className="fw-medium">{r.item_name || '—'}</td>
                  <td className="text-end font-monospace">
                    {qty(r.requested_quantity)} <span className="text-muted fs-11">{r.unit_symbol}</span>
                  </td>
                  <td className="text-end font-monospace text-nowrap">
                    {qty(r.previous_quantity)} → <b>{qty(r.new_quantity)}</b>
                  </td>
                  <td style={{ whiteSpace: 'normal', minWidth: 220 }}>{r.reason}</td>
                  <td>
                    {r.adjusted_by_name || '—'}
                    {r.adjusted_by_id && <small className="text-muted"> ({r.adjusted_by_id})</small>}
                    <small className="d-block text-muted font-monospace">{fmtDate(r.adjusted_at)}</small>
                  </td>
                  <td className="text-center font-monospace">{r.submission_round}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Modal.Body>
      <Modal.Footer>
        <AppButton variant="light" onClick={onHide}>Close</AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default QuantityAdjustmentHistoryModal
