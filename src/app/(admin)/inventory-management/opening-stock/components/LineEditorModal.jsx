'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import React, { useState, useEffect, useRef } from 'react'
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

  const [itemId, setItemId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [binId, setBinId] = useState('')
  const [batchId, setBatchId] = useState('')
  const [enteredUomId, setEnteredUomId] = useState('')
  const [remarks, setRemarks] = useState('')

  // Paginated, server-searchable pickers (opening-stock/utils keys)
  const itemField = useUtilsOptions(openingStockApi.getUtils, 'item', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: (item) => `${item.name || item.item_name || ''} (${item.sku || item.item_sku || ''})`,
    searchParam: 'item_search',
  })
  const uomField = useUtilsOptions(openingStockApi.getUtils, 'uom', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: (u) => {
      const sym = u.symbol || ''
      const nm = u.name || ''
      if (sym && nm && sym !== nm) return `${sym} (${nm})`
      return sym || nm
    },
    searchParam: 'uom_search',
  })
  const binField = useUtilsOptions(openingStockApi.getUtils, 'bins', {
    params: { company_id: companyId, warehouse_id: warehouseId }, enabled: !!show && !!companyId && !!warehouseId,
    labelKey: (b) => (b.code ? `${b.code} - ${b.name}` : b.name),
  })
  const batchField = useUtilsOptions(openingStockApi.getUtils, 'batch', {
    params: { company_id: companyId, item_id: itemId }, enabled: !!show && !!companyId && !!itemId,
    labelKey: 'batch_number',
  })
  const items = itemField.options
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
      const selectedItem = items.find((i) => String(i.id) === String(itemId)) || itemField.optionOf(itemId)
      const baseUomId = selectedItem?.base_uom__id || selectedItem?.base_uom_id || selectedItem?.base_uom
      if (baseUomId) {
        setEnteredUomId(String(baseUomId))
      }
    }
  }, [itemId, items, lineItem])

  // Map options
  const itemOptions = itemField.options
  const binOptions = binField.options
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
                {...itemField.dropdownProps}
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
                {...uomField.dropdownProps}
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
                {...binField.dropdownProps}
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
                {...batchField.dropdownProps}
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
