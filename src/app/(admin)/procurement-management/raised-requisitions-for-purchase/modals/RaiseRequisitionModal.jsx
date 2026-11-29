'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Spinner, Alert } from 'react-bootstrap'
import { showToast } from '@/utils/toast'
import Button from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { raisedRequisitionApi } from '../utils/raisedRequisitionApi'

const RaiseRequisitionModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  companyId = '',
  requisitionOptions = [],
  requisitionDropdown = {},
  submitting = false,
  error = '',
}) => {
  const [requisitionId, setRequisitionId] = useState('')
  const [raiseEntire, setRaiseEntire] = useState(true)
  const [remarks, setRemarks] = useState('')

  // Line items state
  const [lines, setLines] = useState([])
  const [loadingLines, setLoadingLines] = useState(false)
  const [selectedLineIds, setSelectedLineIds] = useState([])
  const setLinesError = (msg) => {
    if (msg) {
      showToast(msg, 'danger')
    }
  }
  const [searchTerm, setSearchTerm] = useState('')

  // Reset form when modal opens/closes
  useEffect(() => {
    if (show) {
      setRequisitionId('')
      setRaiseEntire(true)
      setRemarks('')
      setLines([])
      setSelectedLineIds([])
      setLinesError('')
      setSearchTerm('')
    }
  }, [show])

  // Fetch requisition lines when requisition is selected and raiseEntire is false
  const fetchRequisitionLines = useCallback(async (reqId) => {
    if (!companyId || !reqId) return
    setLoadingLines(true)
    setLinesError('')
    try {
      const utils = await raisedRequisitionApi.getUtils({
        requisition_lines: 'true',
        company_id: companyId,
        requisition_id: reqId,
      })
      const items = utils?.requisition_lines || []
      setLines(items)
      // Pre-select all lines by default
      setSelectedLineIds(items.map((item) => String(item.id)))
    } catch (err) {
      setLinesError(err.message || 'Failed to fetch requisition line items.')
    } finally {
      setLoadingLines(false)
    }
  }, [companyId])

  // Fetch lines if requisitionId is already set when switching to Line Items mode
  useEffect(() => {
    if (requisitionId && !raiseEntire && lines.length === 0) {
      fetchRequisitionLines(requisitionId)
    }
  }, [requisitionId, raiseEntire, lines.length, fetchRequisitionLines])

  // Filter line items based on search term
  const filteredLines = useMemo(() => {
    if (!searchTerm) return lines
    const term = searchTerm.toLowerCase()
    return lines.filter((item) => {
      const name = (item.item_name || item.requisition_item_name || '').toLowerCase()
      const sku = (item.item_sku || item.requisition_item_sku || item.item_code || '').toLowerCase()
      return name.includes(term) || sku.includes(term)
    })
  }, [lines, searchTerm])

  // Handler for toggle select all (only affects filtered results)
  const handleToggleSelectAll = (checked) => {
    if (checked) {
      const filteredIds = filteredLines.map((item) => String(item.id))
      setSelectedLineIds((prev) => Array.from(new Set([...prev, ...filteredIds])))
    } else {
      const filteredIds = new Set(filteredLines.map((item) => String(item.id)))
      setSelectedLineIds((prev) => prev.filter((id) => !filteredIds.has(id)))
    }
  }

  // Check if all filtered lines are selected
  const allFilteredSelected = useMemo(() => {
    if (filteredLines.length === 0) return false
    return filteredLines.every((item) => selectedLineIds.includes(String(item.id)))
  }, [filteredLines, selectedLineIds])

  // Handler for toggle single checkbox
  const handleToggleRow = (lineId, checked) => {
    if (checked) {
      setSelectedLineIds((prev) => [...prev, String(lineId)])
    } else {
      setSelectedLineIds((prev) => prev.filter((id) => id !== String(lineId)))
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!requisitionId) {
      return
    }

    const payload = {
      requisition_id: requisitionId,
      raise_entire: raiseEntire,
      remarks,
    }

    if (!raiseEntire) {
      if (selectedLineIds.length === 0) {
        setLinesError('Please select at least one line item to raise.')
        return
      }
      payload.line_item_ids = selectedLineIds
    }

    onSave(payload)
  }

  const formatCurrency = (value) => {
    if (value == null || isNaN(Number(value))) return '—'
    return Number(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  return (
    <Modal show={show} onHide={onHide} centered size="md">
      <Modal.Header closeButton>
        <Modal.Title className="fs-18">Raise Requisition for PO</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && (
            <Alert variant="danger" className="mb-3">
              {error}
            </Alert>
          )}

          {/* Raise Type selection first */}
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">Raise Type</Form.Label>
            <div className="d-flex gap-4">
              <Form.Check
                type="radio"
                id="raise-entire-true"
                label="Raise Entire Requisition"
                name="raiseEntire"
                checked={raiseEntire}
                onChange={() => {
                  setRaiseEntire(true)
                  setRequisitionId('')
                  setLines([])
                  setSelectedLineIds([])
                  setLinesError('')
                  setSearchTerm('')
                }}
              />
              <Form.Check
                type="radio"
                id="raise-entire-false"
                label="Raise Selected Line Items"
                name="raiseEntire"
                checked={!raiseEntire}
                onChange={() => {
                  setRaiseEntire(false)
                  setRequisitionId('')
                  setLines([])
                  setSelectedLineIds([])
                  setLinesError('')
                  setSearchTerm('')
                }}
              />
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <UniversalSearchableDropdown
              {...requisitionDropdown}
              options={requisitionOptions}
              value={requisitionId}
              label="Approved Requisition"
              onChange={(e) => {
                const val = e.target.value
                setRequisitionId(val)
                setLines([])
                setSelectedLineIds([])
                setLinesError('')
                setSearchTerm('')
                if (!raiseEntire && val) {
                  fetchRequisitionLines(val)
                }
              }}
              placeholder="Select Requisition"
              showIcon={false}
              required
            />
          </Form.Group>

          {/* Conditional Line Items Selection Checkbox List */}
          {requisitionId && !raiseEntire && (
            <div className="mb-3">
              <Form.Label className="fw-semibold d-flex align-items-center gap-2">
                Select Requisition Line Items
                {loadingLines && <Spinner animation="border" size="sm" />}
              </Form.Label>

              {loadingLines ? (
                <div className="text-center py-3 text-muted">
                  <Spinner size="sm" className="me-2" /> Loading line items...
                </div>
              ) : lines.length === 0 ? (
                <div className="text-center py-3 text-muted">
                  No line items found.
                </div>
              ) : (
                <>
                  {/* Search Input */}
                  <Form.Control
                    type="text"
                    placeholder="Search items by name or SKU..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="mb-2"
                  />

                  <div className="border rounded p-3 bg-light-subtle" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {filteredLines.length === 0 ? (
                      <div className="text-center text-muted py-2">
                        No items match your search.
                      </div>
                    ) : (
                      <>
                        {/* Select All Checkbox */}
                        <Form.Check
                          type="checkbox"
                          id="select-all-lines"
                          label={
                            <span className="fw-semibold text-primary">
                              Select All Filtered ({filteredLines.length})
                            </span>
                          }
                          checked={allFilteredSelected}
                          onChange={(e) => handleToggleSelectAll(e.target.checked)}
                          className="mb-3 border-bottom pb-2"
                        />

                        {/* Individual Checkboxes */}
                        {filteredLines.map((item) => {
                          const isSelected = selectedLineIds.includes(String(item.id))
                          const itemName = item.item_name || item.requisition_item_name || '—'
                          const qty = item.requisition_quantity ?? 0
                          const price = item.unit_price || 0
                          const lineTotal = item.line_total || (qty * price)
                          const itemSku = item.item_sku || item.requisition_item_sku || item.item_code || '—'

                          return (
                            <Form.Check
                              key={item.id}
                              type="checkbox"
                              id={`line-checkbox-${item.id}`}
                              checked={isSelected}
                              onChange={(e) => handleToggleRow(item.id, e.target.checked)}
                              className="mb-2"
                              label={
                                <div>
                                  <div className="fw-medium text-dark">{itemName}</div>
                                  <small className="text-muted d-block mt-0.5" style={{ fontSize: '0.75rem' }}>
                                    Qty: <span className="fw-semibold text-dark">{qty}</span> • Price: <span className="fw-semibold text-dark">{formatCurrency(price)}</span> • Total: <span className="fw-semibold text-dark">{formatCurrency(lineTotal)}</span>
                                  </small>
                                  {itemSku && itemSku !== '—' && (
                                    <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                                      SKU/Code: {itemSku}
                                    </small>
                                  )}
                                </div>
                              }
                            />
                          )
                        })}
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          <Form.Group className="mb-3" controlId="raisedRequisitionRemarks">
            <Form.Label>Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter remarks..."
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={submitting || (requisitionId && !raiseEntire && lines.length === 0)}>
            {submitting ? 'Raising...' : 'Raise Requisition'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RaiseRequisitionModal
