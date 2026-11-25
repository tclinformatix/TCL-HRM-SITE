'use client'

import React from 'react'
import { Modal, Row, Col, Badge, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField'

const DebitNoteDetailModal = ({ show, onHide, debitNote }) => {
  if (!debitNote) return null

  const items = debitNote.items || []

  // Helper to format currency/amount to 3 decimal places
  const formatAmount = (val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }

  const getStatusBadge = (status) => {
    let bg = 'secondary'
    if (status === 'APPROVED') bg = 'success'
    else if (status === 'PENDING_APPROVAL') bg = 'warning'
    else if (status === 'DRAFT') bg = 'light text-dark border'
    else if (status === 'REJECTED') bg = 'danger'
    return (
      <Badge bg={bg} className="fw-semibold">
        {debitNote.status_display || status}
      </Badge>
    )
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <Modal.Header closeButton className="border-bottom py-2.5">
        <Modal.Title className="fs-16 fw-semibold text-dark">
          Debit Note Details: {debitNote.debit_note_no}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-3">
        <Row className="g-3">
          <Col md={12}>
            <DetailsCard title="Overview" isEditing={false}>
              <DetailsField label="Debit Note No" value={debitNote.debit_note_no} fontMonospace />
              <DetailsField label="Date" value={debitNote.created_at ? new Date(debitNote.created_at).toLocaleDateString() : (debitNote.date || '—')} fontMonospace />
              <DetailsField label="QC Ref No" value={debitNote.qc_no} fontMonospace />
              <DetailsField label="Supplier" value={debitNote.supplier_name} />
              <IntercompanyLinkField summary={debitNote.intercompany} />
              <DetailsField label="Status">
                {getStatusBadge(debitNote.status)}
              </DetailsField>
              <DetailsField label="Original Inv/GRN Amount" value={formatAmount(debitNote.original_amount_base || debitNote.original_amount)} align="right" />
              <DetailsField label="Total Debit Amount" value={formatAmount(debitNote.total_amount_base || debitNote.debit_amount)} align="right" />
              <DetailsField label="Reason" xl={12} lg={12} sm={12} value={debitNote.reason_type_display || debitNote.reason} />
            </DetailsCard>
          </Col>

          {items.length > 0 && (
            <Col md={12}>
              <div className="card border">
                <div className="card-header bg-light py-2">
                  <h6 className="card-title mb-0 fs-13 text-dark">Line Items</h6>
                </div>
                <div className="card-body p-0">
                  <Table responsive hover striped className="mb-0 align-middle table-sm">
                    <thead className="table-light">
                      <tr>
                        <th className="ps-3 text-start fs-12 text-muted fw-semibold">Item SKU</th>
                        <th className="text-start fs-12 text-muted fw-semibold">Item Name</th>
                        <th className="text-end fs-12 text-muted fw-semibold">Returned Qty</th>
                        <th className="text-end fs-12 text-muted fw-semibold">Price Adjustment</th>
                        <th className="text-end pe-3 fs-12 text-muted fw-semibold">Total Debit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="ps-3 text-start font-monospace text-dark fs-12">{item.sku || item.item_code || item.item_sku || '—'}</td>
                          <td className="text-start fs-12 text-muted fw-semibold">{item.name || item.item_name || '—'}</td>
                          <td className="text-end font-monospace fs-12 text-dark">{formatAmount(item.qty || item.quantity || item.returned_qty)}</td>
                          <td className="text-end font-monospace fs-12 text-dark">{formatAmount(item.price || item.unit_price || item.price_adjustment)}</td>
                          <td className="text-end pe-3 font-monospace fs-12 fw-semibold text-dark">
                            {formatAmount(item.total || item.total_amount || item.total_debit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </div>
            </Col>
          )}
        </Row>
      </Modal.Body>
      <Modal.Footer className="border-top py-2.5">
        <AppButton variant="light" onClick={onHide}>
          Close
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default DebitNoteDetailModal
