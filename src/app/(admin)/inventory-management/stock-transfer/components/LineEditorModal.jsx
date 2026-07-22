'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { stockTransferApi } from '../utils/stockTransferApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const LineEditorModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  sourceWarehouseId,
  destinationWarehouseId,
  requisitionId = '',
  lineItem = null,
  submitting = false,
}) => {
  const [items, setItems] = useState([])
  const [sourceBins, setSourceBins] = useState([])
  const [destinationBins, setDestinationBins] = useState([])
  const [batches, setBatches] = useState([])
  const [uoms, setUoms] = useState([])

  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [sourceBinId, setSourceBinId] = useState('')
  const [destinationBinId, setDestinationBinId] = useState('')
  const [batchId, setBatchId] = useState('')
  const [enteredUomId, setEnteredUomId] = useState('')
  const [remarks, setRemarks] = useState('')

  // Fetch items, source bins, and UOMs when modal opens or sourceWarehouseId changes.
  // For a requisition-governed transfer, the item picker is scoped to the requisition's
  // lines (with remaining transfer qty) instead of the whole source-warehouse stock.
  useEffect(() => {
    if (!show || !companyId || !sourceWarehouseId) return
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, sourceWarehouseId, '',
          requisitionId ? { requisitionId } : {})
        setSourceBins(utils?.bin_location || utils?.bin_locations || utils?.bins || [])
        setUoms(utils?.uom || utils?.uoms || [])
        if (requisitionId) {
          const reqLines = utils?.requisition_lines || []
          setItems(reqLines.map((l) => ({
            id: l.requisition_line_id,           // option value = requisition line
            item_id: l.item_id,
            name: l.item_name,
            sku: l.item_sku,
            available_to_promise: l.pending_transfer,
            base_uom_symbol: l.base_uom_symbol,
            base_uom_id: l.base_uom_id,
          })))
        } else {
          setItems(utils?.items || [])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load source options.', 'danger')
      }
    })()
  }, [show, companyId, sourceWarehouseId, requisitionId])

  // Fetch destination bins when modal opens or destinationWarehouseId changes
  useEffect(() => {
    if (!show || !companyId || !destinationWarehouseId) return
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, destinationWarehouseId)
        setDestinationBins(utils?.bin_location || utils?.bin_locations || utils?.bins || [])
      } catch (err) {
        showToast(err.message || 'Failed to load destination bins.', 'danger')
      }
    })()
  }, [show, companyId, destinationWarehouseId])

  // Fetch batches dynamically when the selected item changes. When requisition-scoped the
  // dropdown value is a requisition_line_id, so resolve the real item id for the lookup.
  useEffect(() => {
    if (!show || !companyId || !itemId) {
      setBatches([])
      return
    }
    const realItemId = requisitionId
      ? (items.find((it) => String(it.id) === String(itemId))?.item_id || '')
      : itemId
    if (!realItemId) {
      setBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, '', realItemId)
        const batchList = utils?.batch || utils?.batches || []
        setBatches(batchList)
        if (batchId && !batchList.some((b) => String(b.id) === String(batchId))) {
          setBatchId('')
        }
      } catch (err) {
        showToast(err.message || 'Failed to load batches for the selected item.', 'danger')
      }
    })()
  }, [show, companyId, itemId, requisitionId, items])

  // Reset form when modal opens or lineItem changes
  useEffect(() => {
    if (show) {
      if (lineItem) {
        setItemId(lineItem.item_id || lineItem.item || '')
        setQuantity(lineItem.entered_quantity || lineItem.quantity || '')
        setSourceBinId(lineItem.source_bin_id || lineItem.source_bin || '')
        setDestinationBinId(lineItem.destination_bin_id || lineItem.destination_bin || '')
        setBatchId(lineItem.batch_id || lineItem.batch || '')
        setEnteredUomId(lineItem.entered_uom_id || lineItem.entered_uom || '')
        setRemarks(lineItem.remarks || '')
      } else {
        setItemId('')
        setQuantity('')
        setSourceBinId('')
        setDestinationBinId('')
        setBatchId('')
        setEnteredUomId('')
        setRemarks('')
      }
    }
  }, [show, lineItem])

  // Find selected item metadata
  const selectedItemData = useMemo(() => {
    return items.find((item) => String(item.id) === String(itemId))
  }, [items, itemId])

  // Determine if stock data (ATP) is present in the response
  const hasAtpData = useMemo(() => {
    if (!selectedItemData) return false
    return selectedItemData.available_to_promise !== undefined
  }, [selectedItemData])

  // Determine ATP limits
  const atpLimit = useMemo(() => {
    if (!selectedItemData || !hasAtpData) return 999999
    return Number(selectedItemData.available_to_promise || 0)
  }, [selectedItemData, hasAtpData])

  // Live projection: how much stays in the source warehouse after this transfer.
  const remainingAfter = useMemo(() => {
    if (!hasAtpData) return null
    return atpLimit - (Number(quantity) || 0)
  }, [hasAtpData, atpLimit, quantity])

  // Auto-fill the entered UoM to the item's base (ledger) UoM — a transfer moves stock in
  // the base unit. Only in add mode; on edit the line's captured UoM is preserved.
  useEffect(() => {
    if (!lineItem && selectedItemData?.base_uom_id) {
      setEnteredUomId(String(selectedItemData.base_uom_id))
    }
  }, [selectedItemData, lineItem])

  // Map options
  const itemOptions = useOpt(items, 'id', (item) => {
    const itemName = item.name || item.item_name || ''
    const itemSku = item.sku || item.item_sku || ''
    if (item.available_to_promise !== undefined) {
      const atp = item.available_to_promise || 0
      return `${itemName} (${itemSku}) - Avail: ${atp}`
    }
    return `${itemName} (${itemSku})`
  })
  const sourceBinOptions = useOpt(sourceBins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const destinationBinOptions = useOpt(destinationBins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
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
    if (qty > atpLimit) {
      showToast(`Entered quantity (${qty}) exceeds the available stock (${atpLimit}).`, 'warning')
      return
    }

    const payload = {
      // Requisition-scoped: the dropdown value is the requisition_line_id, so send the real
      // item_id from the selected row plus requisition_line_id for the backend fulfilment guard.
      item_id: requisitionId ? (selectedItemData?.item_id || itemId) : itemId,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: enteredUomId ? (isNaN(Number(enteredUomId)) ? enteredUomId : Number(enteredUomId)) : undefined,
      source_bin_id: sourceBinId ? sourceBinId : undefined,
      destination_bin_id: destinationBinId ? destinationBinId : undefined,
      batch_id: batchId ? batchId : undefined,
      remarks: remarks.trim() || undefined,
    }
    if (requisitionId) payload.requisition_line_id = itemId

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
                <div className="bg-light p-2 rounded small text-dark">
                  <div className="d-flex justify-content-between align-items-center">
                    <span>Available in source:</span>
                    <strong className="font-monospace text-primary">
                      {selectedItemData.available_to_promise || '0.000'}{' '}
                      {selectedItemData.base_uom_symbol || ''}
                    </strong>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-1">
                    <span>Remaining after transfer:</span>
                    <strong className={`font-monospace ${remainingAfter < 0 ? 'text-danger' : 'text-dark'}`}>
                      {(remainingAfter ?? 0).toFixed(3)}{' '}
                      {selectedItemData.base_uom_symbol || ''}
                    </strong>
                  </div>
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
                label="Source Bin Location"
                options={sourceBinOptions}
                value={sourceBinId}
                onChange={(e) => setSourceBinId(e.target.value)}
                placeholder="Select Source Bin"
                showIcon={false}
              />
            </Col>

            <Col xs={6}>
              <UniversalSearchableDropdown
                label="Destination Bin Location"
                options={destinationBinOptions}
                value={destinationBinId}
                onChange={(e) => setDestinationBinId(e.target.value)}
                placeholder="Select Dest Bin"
                showIcon={false}
              />
            </Col>

            <Col xs={12}>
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
