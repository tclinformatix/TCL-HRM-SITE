'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalActions from '@/components/modals/ModalActions'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const LineEditorModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  warehouseId = '',
  lineItem = null,
  submitting = false,
}) => {
  const [items, setItems] = useState([])
  const [bins, setBins] = useState([])
  const [batches, setBatches] = useState([])
  const [uoms, setUoms] = useState([])
  const [directions, setDirections] = useState({})

  const [itemId, setItemId] = useState('')
  const [direction, setDirection] = useState('IN')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [binId, setBinId] = useState('')
  const [batchId, setBatchId] = useState('')
  const [enteredUomId, setEnteredUomId] = useState('')
  const [remarks, setRemarks] = useState('')

  // Fetch base options (items, uoms, directions)
  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId)
        setUoms(utils?.uom || utils?.uoms || [])
        setDirections(utils?.adjustment_direction || { IN: 'Write-on', OUT: 'Write-off' })
      } catch (err) {
        showToast(err.message || 'Failed to load options for line items.', 'danger')
      }
    })()
  }, [show, companyId])

  // Fetch bins and in-stock items based on warehouse + company
  useEffect(() => {
    if (!show || !companyId || !warehouseId) {
      setBins([])
      setItems([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId, warehouseId)
        setBins(utils?.bin_location || utils?.bin_locations || utils?.bins || [])
        // Only items with available stock in this warehouse can be adjusted.
        const available = utils?.available_items || []
        setItems(available)
        if (!lineItem && available.length === 0) {
          showToast('This warehouse has no items in stock to adjust.', 'warning')
        }
      } catch (err) {
        showToast(err.message || 'Failed to load bin locations for selected warehouse.', 'danger')
      }
    })()
  }, [show, companyId, warehouseId]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch batches based on item + company
  useEffect(() => {
    if (!show || !companyId || !itemId) {
      setBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId, '', itemId)
        setBatches(utils?.batch || utils?.batches || [])
      } catch (err) {
        showToast(err.message || 'Failed to load batch list for selected item.', 'danger')
      }
    })()
  }, [show, companyId, itemId])

  // Reset form when modal opens or lineItem changes
  useEffect(() => {
    if (show) {
      if (lineItem) {
        setItemId(lineItem.item_id || lineItem.item || '')
        setDirection(lineItem.direction || 'IN')
        setQuantity(lineItem.entered_quantity || lineItem.quantity || '')
        setUnitCost(Number(lineItem.unit_cost) || '')
        setBinId(lineItem.bin_id || lineItem.bin || '')
        setBatchId(lineItem.batch_id || lineItem.batch || '')
        setEnteredUomId(lineItem.entered_uom_id || lineItem.entered_uom || '')
        setRemarks(lineItem.remarks || '')
      } else {
        setItemId('')
        setDirection('IN')
        setQuantity('')
        setUnitCost('')
        setBinId('')
        setBatchId('')
        setEnteredUomId('')
        setRemarks('')
      }
    }
  }, [show, lineItem])

  // Map options
  // A line being edited keeps its own item in the list even if its stock has since run out.
  const itemsWithCurrent = useMemo(() => {
    const currentId = lineItem ? (lineItem.item_id || lineItem.item) : null
    if (!currentId || items.some((i) => String(i.id) === String(currentId))) return items
    return [...items, { id: currentId, name: lineItem.item_name || 'Selected item', sku: lineItem.item_sku || '' }]
  }, [items, lineItem])
  const itemOptions = useOpt(itemsWithCurrent, 'id', (item) => `${item.name} (${item.sku})`)
  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const batchOptions = useOpt(batches, 'id', 'batch_number')
  const uomOptions = useOpt(uoms, 'id', 'symbol')
  const directionOptions = useOpt(directions)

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

    let cost = 0
    if (direction === 'IN') {
      cost = Number(unitCost)
      if (isNaN(cost) || cost <= 0) {
        showToast('Unit cost must be greater than 0 for Write-on (IN) lines.', 'warning')
        return
      }
    }

    const payload = {
      item_id: itemId,
      direction: direction,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: enteredUomId ? (isNaN(Number(enteredUomId)) ? enteredUomId : Number(enteredUomId)) : undefined,
      bin_id: binId ? binId : undefined,
      batch_id: batchId ? batchId : undefined,
      unit_cost: direction === 'IN' ? cost : 0,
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

            <Col xs={12}>
              <UniversalSearchableDropdown
                label="Direction (IN/OUT)"
                required
                options={directionOptions}
                value={direction}
                onChange={(e) => {
                  setDirection(e.target.value)
                  if (e.target.value === 'OUT') setUnitCost('')
                }}
                placeholder="Select Direction"
                showIcon={false}
              />
            </Col>

            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Quantity <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0.001"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </Form.Group>
            </Col>

            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Unit Cost {direction === 'IN' && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={direction === 'OUT' ? '' : unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  disabled={direction === 'OUT'}
                  placeholder={direction === 'OUT' ? 'Server WAVG cost used' : 'Enter unit cost'}
                  required={direction === 'IN'}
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
