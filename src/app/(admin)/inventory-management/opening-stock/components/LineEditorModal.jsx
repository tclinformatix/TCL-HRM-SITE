'use client'

import React, { useState, useEffect } from 'react'
import { Form, Modal, Row, Col } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ModalActions from '@/components/modals/ModalActions'
import { openingStockApi } from '../utils/opening-stockApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const LineEditorModal = ({
  show,
  onHide,
  onSubmit,
  companyId,
  costCenterId,
  warehouseId,
  lineItem = null,
  submitting = false,
}) => {
  const [items, setItems] = useState([])
  const [bins, setBins] = useState([])
  const [batches, setBatches] = useState([])
  const [uoms, setUoms] = useState([])

  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [binId, setBinId] = useState('')
  const [batchId, setBatchId] = useState('')
  const [enteredUomId, setEnteredUomId] = useState('')
  const [remarks, setRemarks] = useState('')

  // Fetch items, bins, and UOMs when modal opens
  useEffect(() => {
    if (!show || !companyId) return
    ;(async () => {
      try {
        // Fetch items and UOMs
        const utils = await openingStockApi.getUtils(companyId)
        setItems(utils?.item || utils?.items || [])
        setUoms(utils?.uom || utils?.uoms || [])
      } catch (err) {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    })()
  }, [show, companyId])

  // Fetch bins based on companyId and warehouseId (bins live under a warehouse, not a cost center)
  useEffect(() => {
    if (!show || !companyId || !warehouseId) {
      setBins([])
      return
    }
    ;(async () => {
      try {
        const utils = await openingStockApi.getUtils(companyId, '', '', warehouseId)
        setBins(utils?.bins || [])
      } catch (err) {
        showToast(err.message || 'Failed to load bin locations.', 'danger')
      }
    })()
  }, [show, companyId, warehouseId])

  // Fetch batches dynamically when itemId changes
  useEffect(() => {
    if (!show || !companyId || !itemId) {
      setBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await openingStockApi.getUtils(companyId, itemId)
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
        setItemId(lineItem.item || lineItem.item_id || '')
        setQuantity(lineItem.entered_quantity || lineItem.quantity || '')
        setUnitCost(lineItem.unit_cost || '')
        setBinId(lineItem.bin || lineItem.bin_id || '')
        setBatchId(lineItem.batch || lineItem.batch_id || '')
        setEnteredUomId(lineItem.entered_uom || lineItem.entered_uom_id || '')
        setRemarks(lineItem.remarks || '')
      } else {
        setItemId('')
        setQuantity('')
        setUnitCost('')
        setBinId('')
        setBatchId('')
        setEnteredUomId('')
        setRemarks('')
      }
    }
  }, [show, lineItem])

  // Auto-fill the entered UoM with the item's base UoM when an item is selected (in add mode)
  useEffect(() => {
    if (!lineItem && itemId && items.length > 0) {
      const selectedItem = items.find((i) => String(i.id) === String(itemId))
      const baseUomId = selectedItem?.base_uom__id || selectedItem?.base_uom_id || selectedItem?.base_uom
      if (baseUomId) {
        setEnteredUomId(String(baseUomId))
      }
    }
  }, [itemId, items, lineItem])

  // Map options
  const itemOptions = useOpt(items, 'id', (item) => {
    const itemName = item.name || item.item_name || ''
    const itemSku = item.sku || item.item_sku || ''
    return `${itemName} (${itemSku})`
  })
  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const batchOptions = useOpt(batches, 'id', 'batch_number')
  const uomOptions = useOpt(uoms, 'id', (u) => {
    const sym = u.symbol || ''
    const nm = u.name || ''
    if (sym && nm && sym !== nm) return `${sym} (${nm})`
    return sym || nm
  })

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

    const cost = Number(unitCost)
    if (isNaN(cost) || cost < 0) {
      showToast('Please enter a valid unit cost.', 'warning')
      return
    }

    const payload = {
      item_id: itemId,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: enteredUomId ? (isNaN(Number(enteredUomId)) ? enteredUomId : Number(enteredUomId)) : undefined,
      unit_cost: cost,
      bin_id: binId ? binId : undefined,
      batch_id: batchId ? batchId : undefined,
      serial_numbers: [],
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
              <UniversalSearchableDropdown
                label="Entered UoM"
                options={uomOptions}
                value={enteredUomId}
                onChange={(e) => setEnteredUomId(e.target.value)}
                placeholder="Select UOM"
                showIcon={false}
                disabled={!!lineItem} // Lock UOM on edit if needed
              />
            </Col>

            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">
                  Unit Cost <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  step="0.001"
                  min="0"
                  value={unitCost}
                  onChange={(e) => setUnitCost(e.target.value)}
                  required
                />
              </Form.Group>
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

            <Col xs={12}>
              <UniversalSearchableDropdown
                label="Batch"
                options={batchOptions}
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="Select Batch"
                showIcon={false}
                disabled={!itemId || !!lineItem} // Lock batch on edit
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
            cancelProps={{ icon: 'solar:close-circle-broken' }}
            primaryType="submit"
            primaryLabel="Save"
            primaryIcon="solar:diskette-broken"
            primaryLoading={submitting}
            primaryDisabled={submitting || !itemId || !quantity || !unitCost}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default LineEditorModal
