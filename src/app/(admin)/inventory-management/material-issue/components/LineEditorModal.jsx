'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { materialIssueApi } from '../utils/materialIssueApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const LineEditorModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  projectCode,
  requisitionId = '',
  sourceGrnId = '',
  warehouseId = '',
  lineItem = null,
  submitting = false,
}) => {
  const [items, setItems] = useState([])
  const [bins, setBins] = useState([])
  const [batches, setBatches] = useState([])
  const [uoms, setUoms] = useState([])

  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [binId, setBinId] = useState('')
  const [batchId, setBatchId] = useState('')
  const [enteredUomId, setEnteredUomId] = useState('')
  const [serialNumbersText, setSerialNumbersText] = useState('')
  const [remarks, setRemarks] = useState('')

  // Fetch base options (items and uoms)
  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, projectCode || '', requisitionId || '')
        setUoms(utils?.uom || utils?.uoms || [])

        let fetchedItems = utils?.items || []
        if (sourceGrnId) {
          // GRN-sourced issue: the item picker must offer ONLY the GRN's own received
          // lines (item + remaining-issuable). Options are keyed by grn_line_id so the same
          // item on two GRN lines stays distinct, and the qty field is capped to that
          // line's remaining. Mirrors the requisition-scoped branch below.
          const res = await materialIssueApi.issuableGrnLines(sourceGrnId)
          const grnLines = res?.data?.lines || []
          fetchedItems = grnLines
            .filter((line) => Number(line.remaining_issuable) > 0)
            .map((line) => ({
              id: line.grn_line_id,               // option value = GRN line
              item_id: line.item_id,
              item_name: line.item_name,
              item_sku: line.item_sku,
              available_to_promise: line.remaining_issuable,
              base_uom_symbol: line.base_uom_symbol,
              bin_id: line.bin_id,
              batch_id: line.batch_id,
            }))
        } else if (requisitionId && utils?.requisition_lines?.length > 0) {
          // Map requisition_lines to the shape expected by the dropdown and page
          fetchedItems = utils.requisition_lines.map((line) => ({
            id: line.item_id,
            item_name: line.item_name,
            item_sku: line.item_sku,
            available_to_promise: utils.items?.find((it) => it.id === line.item_id)?.available_to_promise
                                  || line.remaining_quantity_on_requisition_date
                                  || 0,
            base_uom_symbol: line.unit_symbol || line.unit_name,
            is_serial_tracked: line.is_serial_tracked || false,
            serial_required: line.serial_required || false
          }))
        }
        setItems(fetchedItems)
      } catch (err) {
        showToast(err.message || 'Failed to load options for line items.', 'danger')
      }
    })()
  }, [show, companyId, projectCode, requisitionId, sourceGrnId])

  // Fetch bins based on warehouse + company
  useEffect(() => {
    if (!show || !companyId || !warehouseId) {
      setBins([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, '', '', warehouseId)
        setBins(utils?.bin_locations || utils?.bins || [])
      } catch (err) {
        showToast(err.message || 'Failed to load bin locations for selected warehouse.', 'danger')
      }
    })()
  }, [show, companyId, warehouseId])

  // Fetch batches based on item + company. When GRN-scoped the dropdown value is a
  // grn_line_id, so resolve the real item id from the selected row for the batch lookup.
  useEffect(() => {
    if (!show || !companyId || !itemId) {
      setBatches([])
      return
    }
    const realItemId = sourceGrnId
      ? (items.find((it) => String(it.id) === String(itemId))?.item_id || '')
      : itemId
    if (!realItemId) {
      setBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await materialIssueApi.getUtils(companyId, '', '', '', realItemId)
        setBatches(utils?.batch || utils?.batches || [])
      } catch (err) {
        showToast(err.message || 'Failed to load batch list for selected item.', 'danger')
      }
    })()
  }, [show, companyId, itemId, sourceGrnId, items])

  // Reset form when modal opens or lineItem changes
  useEffect(() => {
    if (show) {
      if (lineItem) {
        setItemId(lineItem.item_id || lineItem.item || '')
        setQuantity(lineItem.entered_quantity || lineItem.quantity || '')
        setBinId(lineItem.bin_id || lineItem.bin || '')
        setBatchId(lineItem.batch_id || lineItem.batch || '')
        setEnteredUomId(lineItem.entered_uom_id || lineItem.entered_uom || '')
        setSerialNumbersText(Array.isArray(lineItem.serial_numbers) ? lineItem.serial_numbers.join(', ') : '')
        setRemarks(lineItem.remarks || '')
      } else {
        setItemId('')
        setQuantity('')
        setBinId('')
        setBatchId('')
        setEnteredUomId('')
        setSerialNumbersText('')
        setRemarks('')
      }
    }
  }, [show, lineItem])

  // Find selected item metadata
  const selectedItemData = useMemo(() => {
    return items.find((item) => String(item.id) === String(itemId))
  }, [items, itemId])

  // Determine ATP presence
  const hasAtpData = useMemo(() => {
    if (!selectedItemData) return false
    return selectedItemData.available_to_promise !== undefined
  }, [selectedItemData])

  // Determine ATP limits
  const atpLimit = useMemo(() => {
    if (!selectedItemData || !hasAtpData) return 999999
    return Number(selectedItemData.available_to_promise || 0)
  }, [selectedItemData, hasAtpData])

  // Map options
  const itemOptions = useOpt(items, 'id', (item) => {
    if (item.available_to_promise !== undefined) {
      const atp = item.available_to_promise || 0
      return `${item.item_name} (${item.item_sku}) - Avail: ${atp}`
    }
    return `${item.item_name} (${item.item_sku})`
  })
  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const batchOptions = useOpt(batches, 'id', 'batch_number')
  const uomOptions = useOpt(uoms, 'id', 'symbol')

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!itemId) {
      showToast('Please select an item.', 'warning')
      return
    }

    const qty = Number(quantity)
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid quantity greater than 0.', 'warning')
      return
    }

    // Check ATP limit
    if (hasAtpData && qty > atpLimit) {
      showToast(`Entered quantity (${qty}) exceeds the available stock (${atpLimit}).`, 'warning')
      return
    }

    // Check serial numbers if item is serial tracked
    const serials = serialNumbersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const isSerialTracked = selectedItemData?.is_serial_tracked || selectedItemData?.serial_required
    if (isSerialTracked && serials.length !== qty) {
      showToast(
        `This item is serial-tracked. You must provide exactly ${qty} serial number(s) (found: ${serials.length}).`,
        'warning'
      )
      return
    }

    const payload = {
      // GRN-sourced: the dropdown value is the grn_line_id, so send the real item_id from
      // the selected row plus grn_line_id for the backend provenance/quantity guard.
      item_id: sourceGrnId ? (selectedItemData?.item_id || itemId) : itemId,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: enteredUomId ? (isNaN(Number(enteredUomId)) ? enteredUomId : Number(enteredUomId)) : undefined,
      bin_id: binId ? binId : undefined,
      batch_id: batchId ? batchId : undefined,
      serial_numbers: serials,
      remarks: remarks.trim() || undefined,
    }
    if (sourceGrnId) payload.grn_line_id = itemId

    onSubmit(payload)
  }

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton={!submitting}>
        <Modal.Title className="fs-16 fw-semibold">
          {lineItem ? 'Edit Line Item' : 'Add Line Item'}
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12}>
              <UniversalSearchableDropdown
                label="Item"
                required
                options={itemOptions}
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                placeholder="Select Item"
                showIcon={false}
                disabled={!!lineItem} // Lock item on edit
              />
            </Col>

            {selectedItemData && hasAtpData && (
              <Col xs={12}>
                <div className="bg-light p-2 rounded small text-dark d-flex justify-content-between align-items-center">
                  <span>Available to Promise (ATP):</span>
                  <strong className="font-monospace text-primary">
                    {selectedItemData.available_to_promise || '0.000'}{' '}
                    {selectedItemData.base_uom_symbol || ''}
                  </strong>
                </div>
              </Col>
            )}

            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Quantity <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  max={atpLimit}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col xs={6}>
              <UniversalSearchableDropdown
                label="Entered UoM"
                options={uomOptions}
                value={enteredUomId}
                onChange={(e) => setEnteredUomId(e.target.value)}
                placeholder="Select UOM"
                showIcon={false}
              />
            </Col>

            <Col xs={6}>
              <UniversalSearchableDropdown
                label="Bin Location"
                options={binOptions}
                value={binId}
                onChange={(e) => setBinId(e.target.value)}
                placeholder="Select Bin"
                showIcon={false}
              />
            </Col>

            <Col xs={6}>
              <UniversalSearchableDropdown
                label="Batch"
                options={batchOptions}
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="Select Batch"
                showIcon={false}
                disabled={!itemId}
              />
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Serial Numbers {selectedItemData?.is_serial_tracked && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={serialNumbersText}
                  onChange={(e) => setSerialNumbersText(e.target.value)}
                  placeholder="Enter comma-separated serial numbers (e.g. SN1, SN2, SN3)"
                />
                <Form.Text className="text-muted fs-11">
                  Provide exactly 1 serial number per quantity if serial-tracked.
                </Form.Text>
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter comments/remarks"
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={onHide}
            disabled={submitting}
          >
            Cancel
          </AppButton>
          <AppButton
            variant="primary"
            size="sm"
            type="submit"
            disabled={submitting || !itemId || !quantity}
          >
            {submitting ? 'Saving...' : 'Save'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default LineEditorModal
