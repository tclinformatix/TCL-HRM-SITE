'use client'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner, Table } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalActions from '@/components/modals/ModalActions'
import { grnApi } from '../utils/grnApi'
import { showToast } from '@/utils/toast'

/**
 * Receive General Items from Requisition.
 *
 * Receives a requisition's GENERAL (non-budget) items straight into stock — no PO, no
 * supplier, no payable. The user picks a requisition (only those with open general lines) and
 * a destination warehouse; each general line is seeded with its pending-receive quantity and a
 * unit cost (defaulted to the live moving-average, editable).
 */
const CreateGeneralGrnModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  submitting = false,
}) => {
  const [requisitionId, setRequisitionId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [receiveDate, setReceiveDate] = useState('')
  const [remarks, setRemarks] = useState('')

  const warehouseField = useUtilsOptions(grnApi.getUtils, 'warehouse', {
    params: { company_id: companyId },
    enabled: !!show && !!companyId,
    labelKey: (w) => `${w.code || ''} - ${w.name || ''}`,
  })
  const warehouseOptions = warehouseField.options
  const [lines, setLines] = useState([])
  const [loadingLines, setLoadingLines] = useState(false)

  // Reset + load warehouses when the modal opens. Requisitions are backend-searched
  // via grnApi.lookups.requisitions, not preloaded.
  useEffect(() => {
    if (!show) return
    setRequisitionId('')
    setWarehouseId('')
    setReceiveDate(new Date().toLocaleDateString('en-CA'))
    setRemarks('')
    setLines([])

  }, [show, companyId])

  // Load the requisition's open general lines (with default unit cost per chosen warehouse).
  useEffect(() => {
    if (!requisitionId || !companyId) {
      setLines([])
      return
    }
    ;(async () => {
      setLoadingLines(true)
      try {
        const data = await grnApi.getUtils({
          company_id: companyId,
          requisition_general_lines: 'true',
          requisition_id: requisitionId,
          warehouse_id: warehouseId,
        })
        setLines(
          (data.requisition_general_lines || []).map((l) => {
            const pending = Number(l.pending_receive || 0)
            return {
              requisition_line_id: l.requisition_line_id,
              item_id: l.item_id,
              item_name: l.item_name,
              item_sku: l.item_sku,
              requisition_quantity: Number(l.requisition_quantity || 0),
              prev_received_quantity: Number(l.received_quantity || 0),
              pending_receive: pending,
              received_quantity: pending > 0 ? String(pending) : '0',
              challan_quantity: '',
              received_unit_cost: String(Number(l.default_unit_cost || 0).toFixed(3)),
              remarks: '',
            }
          })
        )
      } catch (err) {
        showToast(err.message || 'Failed to load requisition lines.', 'danger')
      } finally {
        setLoadingLines(false)
      }
    })()
  }, [requisitionId, warehouseId, companyId])

  const handleLineChange = (index, field, value) => {
    setLines((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!requisitionId) return showToast('Please select a Requisition.', 'warning')
    if (!warehouseId) return showToast('Please select a Warehouse.', 'warning')
    if (!receiveDate) return showToast('Please select a Receive Date.', 'warning')

    const submittedLines = lines
      .filter((l) => Number(l.received_quantity || 0) > 0)
      .map((l) => ({
        requisition_line_id: String(l.requisition_line_id),
        received_quantity: String(Number(l.received_quantity || 0).toFixed(3)),
        challan_quantity: l.challan_quantity === '' || l.challan_quantity == null ? null : String(Number(l.challan_quantity).toFixed(3)),
        received_unit_cost: String(Number(l.received_unit_cost || 0).toFixed(3)),
        remarks: (l.remarks || '').trim() || null,
      }))

    if (submittedLines.length === 0) {
      return showToast('Enter a received quantity greater than 0 for at least one item.', 'warning')
    }
    for (const l of lines) {
      const qty = Number(l.received_quantity || 0)
      if (qty > l.pending_receive) {
        return showToast(
          `Received quantity for "${l.item_name}" exceeds the pending-receive quantity (${l.pending_receive}).`,
          'warning'
        )
      }
      if (qty > 0 && Number(l.received_unit_cost || 0) <= 0) {
        return showToast(`Enter a unit cost for "${l.item_name}".`, 'warning')
      }
    }

    onSubmit({
      requisition_id: requisitionId,
      warehouse_id: warehouseId,
      receive_date: receiveDate,
      remarks: remarks.trim() || null,
      lines: submittedLines,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="xl">
      <Modal.Header closeButton className="border-bottom py-2.5">
        <Modal.Title className="fs-16 fw-semibold text-dark">
          Receive General Items from Requisition
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="p-3" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                key={`req-${companyId}`}
                valueKey="id"
                labelKey="label"
                label="Requisition"
                required
                fetchOptions={(search, page) => grnApi.lookups.requisitions({ company_id: companyId }, search, page)}
                value={requisitionId}
                onChange={(e) => setRequisitionId(e.target.value)}
                placeholder="Search Requisition (general items)"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <UniversalSearchableDropdown
                label="Warehouse"
                required
                {...warehouseField.dropdownProps}
                options={warehouseOptions}
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                placeholder="Select Warehouse"
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Receive Date <span className="text-danger">*</span>
                </Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={receiveDate}
                  onChange={(e) => setReceiveDate(e.target.value)}
                  max={new Date().toLocaleDateString('en-CA')}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter remarks..."
                />
              </Form.Group>
            </Col>
          </Row>

          {requisitionId && (
            <div className="mt-4">
              <h6 className="fw-semibold text-primary border-bottom pb-1.5 mb-2 fs-13">
                General Items
              </h6>
              {loadingLines ? (
                <div className="d-flex justify-content-center py-4">
                  <Spinner animation="border" size="sm" className="text-primary me-2" />
                  <span className="text-muted small">Loading items...</span>
                </div>
              ) : lines.length === 0 ? (
                <div className="text-center py-3 text-muted small">
                  No open general items on this requisition.
                </div>
              ) : (
                <div className="table-responsive border rounded">
                  <Table className="align-middle mb-0 table-sm" hover>
                    <thead className="table-light">
                      <tr>
                        <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 200 }}>Item</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>Requisitioned</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>Received</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>Pending</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 110 }} title="Quantity written on the supplier's challan (optional)">Challan Qty</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 110 }}>Receive Qty</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 120 }}>Unit Cost</th>
                        <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, idx) => (
                        <tr key={line.requisition_line_id}>
                          <td className="px-2 py-1.5 fs-12">
                            <span className="fw-semibold text-dark d-block">{line.item_name}</span>
                            <small className="text-muted font-monospace">{line.item_sku}</small>
                          </td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace">{line.requisition_quantity}</td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace">{line.prev_received_quantity}</td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace fw-semibold text-danger">{line.pending_receive}</td>
                          <td className="px-2 py-1.5">
                            <Form.Control
                              type="number"
                              size="sm"
                              className="text-end font-monospace"
                              value={line.challan_quantity}
                              onChange={(e) => handleLineChange(idx, 'challan_quantity', e.target.value)}
                              min={0}
                              step="0.001"
                              placeholder="As per challan"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Form.Control
                              type="number"
                              size="sm"
                              className="text-end font-monospace"
                              value={line.received_quantity}
                              onChange={(e) => handleLineChange(idx, 'received_quantity', e.target.value)}
                              min={0}
                              max={line.pending_receive}
                              step="0.001"
                              disabled={line.pending_receive <= 0}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Form.Control
                              type="number"
                              size="sm"
                              className="text-end font-monospace"
                              value={line.received_unit_cost}
                              onChange={(e) => handleLineChange(idx, 'received_unit_cost', e.target.value)}
                              min={0}
                              step="0.001"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Form.Control
                              as="textarea"
                              rows={2}
                              size="sm"
                              value={line.remarks}
                              onChange={(e) => handleLineChange(idx, 'remarks', e.target.value)}
                              placeholder="Remarks"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-top py-2.5">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel="Receive General Items"
            primaryLoading={submitting}
            primaryDisabled={submitting || !requisitionId || !warehouseId || loadingLines}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateGeneralGrnModal
