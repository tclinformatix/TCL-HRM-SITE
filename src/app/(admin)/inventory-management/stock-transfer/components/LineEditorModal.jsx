'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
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

  // Fetch items, source bins, and UOMs when modal opens or sourceWarehouseId changes
  useEffect(() => {
    if (!show || !companyId || !sourceWarehouseId) return
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, sourceWarehouseId)
        setItems(utils?.items || [])
        setSourceBins(utils?.bin_location || utils?.bin_locations || utils?.bins || [])
        setUoms(utils?.uom || utils?.uoms || [])
      } catch (err) {
        showToast(err.message || 'Failed to load source options.', 'danger')
      }
    })()
  }, [show, companyId, sourceWarehouseId])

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

  // Fetch batches dynamically when itemId changes
  useEffect(() => {
    if (!show || !companyId || !itemId) {
      setBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, '', itemId)
        const batchList = utils?.batch || utils?.batches || []
        setBatches(batchList)
        if (batchId && !batchList.some((b) => String(b.id) === String(batchId))) {
          setBatchId('')
        }
      } catch (err) {
        showToast(err.message || 'Failed to load batches for the selected item.', 'danger')
      }
    })()
  }, [show, companyId, itemId])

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

  // Determine if stock data (ATP/Qty On Hand) is present in the response
  const hasAtpData = useMemo(() => {
    if (!selectedItemData) return false
    return (
      selectedItemData.available_to_promise !== undefined ||
      selectedItemData.qty_on_hand !== undefined
    )
  }, [selectedItemData])

  // Determine ATP limits
  const atpLimit = useMemo(() => {
    if (!selectedItemData || !hasAtpData) return 999999
    return Number(selectedItemData.available_to_promise || selectedItemData.qty_on_hand || 0)
  }, [selectedItemData, hasAtpData])

  // Map options
  const itemOptions = useOpt(items, 'id', (item) => {
    const itemName = item.name || item.item_name || ''
    const itemSku = item.sku || item.item_sku || ''
    if (item.available_to_promise !== undefined || item.qty_on_hand !== undefined) {
      const atp = item.available_to_promise || item.qty_on_hand || 0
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
      item_id: itemId,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: enteredUomId ? (isNaN(Number(enteredUomId)) ? enteredUomId : Number(enteredUomId)) : undefined,
      source_bin_id: sourceBinId ? sourceBinId : undefined,
      destination_bin_id: destinationBinId ? destinationBinId : undefined,
      batch_id: batchId ? batchId : undefined,
      remarks: remarks.trim() || undefined,
    }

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
                    {selectedItemData.available_to_promise || selectedItemData.qty_on_hand || '0.000'}{' '}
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
