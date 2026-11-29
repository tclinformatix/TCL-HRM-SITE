'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { stockTransferApi } from '../utils/stockTransferApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import ModalActions from '@/components/modals/ModalActions'

const itemLabel = (item) => {
  const itemName = item.name || item.item_name || ''
  const itemSku = item.sku || item.item_sku || ''
  if (item.available_to_promise !== undefined) {
    return `${itemName} (${itemSku}) - Avail: ${item.available_to_promise || 0}`
  }
  return `${itemName} (${itemSku})`
}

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

  const [reqItems, setReqItems] = useState([])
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
        if (requisitionId) {
          // A requisition's own lines (with remaining transfer qty) — a document's lines, not paged.
          const utils = await stockTransferApi.getUtils({
            company_id: companyId,
            requisition_id: requisitionId,
            requisition_lines: 'true',
          })
          const reqLines = utils?.requisition_lines || []
          setReqItems(reqLines.map((l) => ({
            id: l.requisition_line_id,           // option value = requisition line
            item_id: l.item_id,
            name: l.item_name,
            sku: l.item_sku,
            available_to_promise: l.pending_transfer,
            base_uom_symbol: l.base_uom_symbol,
            base_uom_id: l.base_uom_id,
          })))
        } else {
          setReqItems([])
        }
      } catch (err) {
        showToast(err.message || 'Failed to load source options.', 'danger')
      }
    })()
  }, [show, companyId, sourceWarehouseId, requisitionId])

  // Paginated, server-searchable pickers (stock-transfer/utils keys). Without a
  // requisition, the item picker pages through what is on hand in the source warehouse.
  const sourceItemField = useUtilsOptions(stockTransferApi.getUtils, 'items', {
    params: { company_id: companyId, warehouse_id: sourceWarehouseId },
    enabled: !!show && !!companyId && !!sourceWarehouseId && !requisitionId,
    labelKey: itemLabel,
    searchParam: 'item_search',
  })
  const items = requisitionId ? reqItems : sourceItemField.options
  const uomField = useUtilsOptions(stockTransferApi.getUtils, 'uom', {
    params: { company_id: companyId },
enabled: !!show && !!companyId,
    labelKey: 'symbol',
searchParam: 'uom_search',
  })
  const sourceBinField = useUtilsOptions(stockTransferApi.getUtils, 'bin_location', {
    params: { company_id: companyId, warehouse_id: sourceWarehouseId },
    enabled: !!show && !!companyId && !!sourceWarehouseId,
    labelKey: (b) => (b.code ? `${b.code} - ${b.name}` : b.name),
  })
  const destinationBinField = useUtilsOptions(stockTransferApi.getUtils, 'bin_location', {
    params: { company_id: companyId, warehouse_id: destinationWarehouseId },
    enabled: !!show && !!companyId && !!destinationWarehouseId,
    labelKey: (b) => (b.code ? `${b.code} - ${b.name}` : b.name),
  })
  // When requisition-scoped the item value is a requisition_line_id: resolve the real item.
  const realItemId = requisitionId
    ? (items.find((it) => String(it.id) === String(itemId))?.item_id || '')
    : itemId
  const batchField = useUtilsOptions(stockTransferApi.getUtils, 'batch', {
    params: { company_id: companyId, item_id: realItemId },
    enabled: !!show && !!companyId && !!realItemId,
    labelKey: 'batch_number',
  })
  // A batch belongs to one item: drop the picked batch when the user switches item.
  const prevItemRef = useRef(itemId)
  useEffect(() => {
    if (prevItemRef.current && prevItemRef.current !== itemId) setBatchId('')
    prevItemRef.current = itemId
  }, [itemId])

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
    return items.find((item) => String(item.id) === String(itemId)) || (!requisitionId && sourceItemField.optionOf(itemId)) || undefined
  }, [items, itemId]) // eslint-disable-line react-hooks/exhaustive-deps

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
  const itemOptions = useOpt(items, 'id', itemLabel)
  const sourceBinOptions = sourceBinField.options
  const destinationBinOptions = destinationBinField.options
  const batchOptions = batchField.options
  const uomOptions = uomField.options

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
                {...(requisitionId ? {} : sourceItemField.dropdownProps)}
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
                {...uomField.dropdownProps}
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
                {...sourceBinField.dropdownProps}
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
                {...destinationBinField.dropdownProps}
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
                {...batchField.dropdownProps}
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
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel={submitting ? 'Saving...' : 'Save'}
            primaryDisabled={submitting || !itemId || !quantity}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default LineEditorModal
