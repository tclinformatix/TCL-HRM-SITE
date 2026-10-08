'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col, Spinner, Table } from 'react-bootstrap'
import ModalActions from '@/components/modals/ModalActions'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { grnApi } from '../utils/grnApi'
import { showToast } from '@/utils/toast'

const CreateGrnModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  warehouseOptions = [],
  currencyOptions = [],
  submitting = false,
}) => {
  const [poId, setPoId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [challanNo, setChallanNo] = useState('')
  const [receiveDate, setReceiveDate] = useState('')
  const [currencyId, setCurrencyId] = useState('')
  const [exchangeRate, setExchangeRate] = useState('1.000')
  const [remarks, setRemarks] = useState('')

  const [lines, setLines] = useState([])
  const [loadingLines, setLoadingLines] = useState(false)
  // An employee-paid purchase has no header challan: one receipt covers all its
  // shops, and each line carries its own shop's challan from the purchase.
  const [settlementMode, setSettlementMode] = useState('SUPPLIER')
  const [purchasedBy, setPurchasedBy] = useState('')
  const isEmployeeSettled = settlementMode === 'EMPLOYEE'

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setPoId('')
      setWarehouseId('')
      setChallanNo('')
      setReceiveDate(new Date().toISOString().split('T')[0])
      setCurrencyId(currencyOptions[0]?.value || '')
      setExchangeRate('1.000')
      setRemarks('')
      setLines([])
      setSettlementMode('SUPPLIER')
      setPurchasedBy('')
    }
  }, [show, currencyOptions])

  // Load line items when PO changes
  useEffect(() => {
    if (!poId || !companyId) {
      setLines([])
      return
    }

    const fetchPoLines = async () => {
      setLoadingLines(true)
      try {
        const data = await grnApi.getUtils(companyId, poId)
        const poLines = data.po_lines || []
        const selectedPo = (data.purchase_orders || []).find(
          (row) => String(row.id) === String(poId)
        )
        setSettlementMode(selectedPo?.settlement_mode || 'SUPPLIER')
        setPurchasedBy(selectedPo?.settlement_employee__employee_full_name || '')

        setLines(
          poLines.map((line) => {
            const ordered = Number(line.ordered_quantity || 0)
            const received = Number(line.received_quantity || 0)
            const remaining = Math.max(0, ordered - received)

            return {
              po_line_item_id: line.id,
              item_name: line.item_name,
              item_sku: line.item_sku,
              ordered_quantity: ordered,
              prev_received_quantity: received,
              remaining_quantity: remaining,
              unit_symbol: line.unit_symbol || 'UOM',
              shop_name: line.shop_name || '',
              shop_challan_no: line.challan_document_no || line.challan_no || line.challan_invoice_no || '',
              received_quantity: remaining > 0 ? String(remaining) : '0',
              challan_quantity: '',
              transport_cost: '0.00',
              load_unload_cost: '0.00',
              remarks: '',
            }
          })
        )
      } catch (err) {
        showToast(err.message || 'Failed to fetch Purchase Order lines.', 'danger')
      } finally {
        setLoadingLines(false)
      }
    }

    fetchPoLines()
  }, [poId, companyId])

  const handleLineChange = (index, field, value) => {
    setLines((prevLines) => {
      const newLines = [...prevLines]
      newLines[index] = { ...newLines[index], [field]: value }
      return newLines
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!poId) {
      showToast('Please select a Purchase Order.', 'warning')
      return
    }
    if (!warehouseId) {
      showToast('Please select a Warehouse.', 'warning')
      return
    }
    if (!isEmployeeSettled && !challanNo.trim()) {
      showToast('Please enter a Challan Number.', 'warning')
      return
    }
    if (!receiveDate) {
      showToast('Please select a Receive Date.', 'warning')
      return
    }
    if (!currencyId) {
      showToast('Please select a Currency.', 'warning')
      return
    }

    // Submit only lines with positive received quantity
    const submittedLines = lines
      .filter((l) => Number(l.received_quantity || 0) > 0)
      .map((l) => ({
        po_line_item_id: String(l.po_line_item_id),
        received_quantity: String(Number(l.received_quantity || 0).toFixed(3)),
        challan_quantity: l.challan_quantity === '' || l.challan_quantity == null ? null : String(Number(l.challan_quantity).toFixed(3)),
        transport_cost: String(Number(l.transport_cost || 0).toFixed(3)),
        load_unload_cost: String(Number(l.load_unload_cost || 0).toFixed(3)),
        remarks: l.remarks.trim() || null,
      }))

    if (submittedLines.length === 0) {
      showToast('Please enter a received quantity greater than 0 for at least one item.', 'warning')
      return
    }

    // Validate quantities against remaining limit
    for (const l of lines) {
      const qty = Number(l.received_quantity || 0)
      if (qty > l.remaining_quantity) {
        showToast(
          `Received quantity for "${l.item_name}" exceeds the remaining ordered quantity (${l.remaining_quantity}).`,
          'warning'
        )
        return
      }
    }

    const payload = {
      purchase_order_id: poId,
      warehouse_id: warehouseId,
      // Blank for an employee purchase — the challans live on its shop bills.
      challan_no: isEmployeeSettled ? null : challanNo.trim(),
      receive_date: receiveDate,
      transport_cost_currency_id: Number(currencyId),
      transport_cost_exchange_rate: String(Number(exchangeRate || 1).toFixed(3)),
      remarks: remarks.trim() || null,
      lines: submittedLines,
    }

    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered size="xl">
      <Modal.Header closeButton className="border-bottom py-2.5">
        <Modal.Title className="fs-16 fw-semibold text-dark">Create Materials Received (GRN)</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="p-3" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          <Row className="g-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                key={`po-${companyId}`}
                valueKey="id"
                labelKey="label"
                label="Purchase Order"
                required
                fetchOptions={(search, page) => grnApi.lookups.purchaseOrders({ company_id: companyId }, search, page)}
                value={poId}
                onChange={(e) => setPoId(e.target.value)}
                placeholder="Search Purchase Order"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Warehouse"
                required
                options={warehouseOptions}
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                placeholder="Select Warehouse"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              {isEmployeeSettled ? (
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">Challan Number</Form.Label>
                  <div className="border rounded bg-light-subtle px-2 py-2 fs-12 text-muted">
                    Not needed — this purchase was paid in cash
                    {purchasedBy ? ` by ${purchasedBy}` : ''}, and one receipt covers
                    every shop. Each item keeps its own shop&apos;s challan, shown in the
                    table below.
                  </div>
                </Form.Group>
              ) : (
                <Form.Group>
                  <Form.Label className="fs-12 text-muted mb-1">
                    Challan Number <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={challanNo}
                    onChange={(e) => setChallanNo(e.target.value)}
                    placeholder="e.g. CH-2026-001"
                    required
                  />
                </Form.Group>
              )}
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

            <Col md={6}>
              <UniversalSearchableDropdown
                label="Transport Cost Currency"
                required
                options={currencyOptions}
                value={currencyId}
                onChange={(e) => setCurrencyId(e.target.value)}
                placeholder="Select Currency"
                showIcon={false}
              />
            </Col>

            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Exchange Rate <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  value={exchangeRate}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val === '' || /^\d*\.?\d{0,3}$/.test(val)) setExchangeRate(val)
                  }}
                  onBlur={() => {
                    const num = parseFloat(exchangeRate)
                    setExchangeRate(isNaN(num) ? '1.000' : num.toFixed(3))
                  }}
                  placeholder="1.000"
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

          {poId && (
            <div className="mt-4">
              <h6 className="fw-semibold text-primary border-bottom pb-1.5 mb-2 fs-13">Line Items</h6>
              {loadingLines ? (
                <div className="d-flex justify-content-center py-4">
                  <Spinner animation="border" size="sm" className="text-primary me-2" />
                  <span className="text-muted small">Loading items...</span>
                </div>
              ) : lines.length === 0 ? (
                <div className="text-center py-3 text-muted small">No items found for this Purchase Order.</div>
              ) : (
                <div className="table-responsive border rounded">
                  <Table className="align-middle mb-0 table-sm" hover>
                    <thead className="table-light">
                      <tr>
                        {isEmployeeSettled && (
                          <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>Shop bill</th>
                        )}
                        <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 200 }}>Item Description</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 80 }}>Ordered</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 80 }}>Received</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 80 }}>Remaining</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 100 }} title="Quantity written on the supplier's challan (optional)">Challan Qty</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 100 }}>Receive Qty</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 100 }}>Transport Cost</th>
                        <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 100 }}>Load/Unload Cost</th>
                        <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line, idx) => (
                        <tr key={line.po_line_item_id}>
                          {isEmployeeSettled && (
                            <td className="px-2 py-1.5 fs-12">
                              <span className="fw-semibold text-dark d-block">{line.shop_name || '—'}</span>
                              <small className="text-muted font-monospace">
                                {line.shop_challan_no || 'No challan'}
                              </small>
                            </td>
                          )}
                          <td className="px-2 py-1.5 fs-12">
                            <span className="fw-semibold text-dark d-block">{line.item_name}</span>
                            <small className="text-muted font-monospace">{line.item_sku}</small>
                          </td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                            {line.ordered_quantity} <small className="text-muted">{line.unit_symbol}</small>
                          </td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                            {line.prev_received_quantity} <small className="text-muted">{line.unit_symbol}</small>
                          </td>
                          <td className="px-2 py-1.5 fs-12 text-end font-monospace fw-semibold text-danger">
                            {line.remaining_quantity} <small className="text-muted">{line.unit_symbol}</small>
                          </td>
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
                              max={line.remaining_quantity}
                              step="0.001"
                              disabled={line.remaining_quantity <= 0}
                            />
                          </td>
                           <td className="px-2 py-1.5">
                            <Form.Control
                              type="number"
                              size="sm"
                              className="text-end font-monospace"
                              value={line.transport_cost}
                              onChange={(e) => handleLineChange(idx, 'transport_cost', e.target.value)}
                              min={0}
                              step="0.001"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Form.Control
                              type="number"
                              size="sm"
                              className="text-end font-monospace"
                              value={line.load_unload_cost}
                              onChange={(e) => handleLineChange(idx, 'load_unload_cost', e.target.value)}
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
            primaryLabel="Create Materials Received"
            primaryLoading={submitting}
            primaryDisabled={submitting || !poId || !warehouseId || !challanNo || loadingLines}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default CreateGrnModal
