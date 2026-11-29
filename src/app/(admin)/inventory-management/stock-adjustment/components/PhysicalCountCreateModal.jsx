'use client'
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import React, { useState, useEffect, useRef } from 'react'
import { Form, Modal, Row, Col, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { physicalCountApi } from '../utils/physicalCountApi'
import ModalActions from '@/components/modals/ModalActions'

export const PhysicalCountCreateModal = ({ show, onHide, companyId, onSubmitSuccess }) => {
  const [submitting, setSubmitting] = useState(false)

  // Dropdown options

  // Form states
  const [warehouse, setWarehouse] = useState('')
  const [countDate, setCountDate] = useState(() => new Date().toISOString().split('T')[0])
  const [remarks, setRemarks] = useState('')
  const [lines, setLines] = useState([{ item_id: '', counted_quantity: '', remarks: '' }])

  // Reset states on open
  useEffect(() => {
    if (show) {
      setWarehouse('')
      setCountDate(new Date().toISOString().split('T')[0])
      setRemarks('')
      setLines([{ item_id: '', counted_quantity: '', remarks: '' }])
    }
  }, [show])

  // Paginated pickers (physical-count/utils). Only items in stock in the selected
  // warehouse can be counted, so items come from that warehouse's `available_items`.
  const warehouseField = useUtilsOptions(physicalCountApi.getUtils, 'warehouses', {
    params: { company_id: companyId },
enabled: !!show && !!companyId,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const itemField = useUtilsOptions(physicalCountApi.getUtils, 'available_items', {
    params: { company_id: companyId, warehouse_id: warehouse },
    enabled: !!show && !!companyId && !!warehouse,
    labelKey: (i) => `${i.sku} - ${i.name}`,
  })
  const warehouseOptions = warehouseField.options
  const itemOptions = itemField.options

  // Lines picked for one warehouse don't carry over to another (its stock differs).
  const prevWarehouseRef = useRef(warehouse)
  useEffect(() => {
    if (prevWarehouseRef.current && prevWarehouseRef.current !== warehouse) {
      setLines([{ item_id: '', counted_quantity: '', remarks: '' }])
    }
    prevWarehouseRef.current = warehouse
  }, [warehouse])
  useEffect(() => {
    if (show && warehouse && !itemField.loading && itemField.count === 0 && itemField.options.length === 0) {
      showToast('This warehouse has no items in stock to count.', 'warning')
    }
  }, [itemField.loading]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAddLine = () => {
    setLines([...lines, { item_id: '', counted_quantity: '', remarks: '' }])
  }

  const handleRemoveLine = (index) => {
    const updated = lines.filter((_, idx) => idx !== index)
    setLines(updated.length > 0 ? updated : [{ item_id: '', counted_quantity: '', remarks: '' }])
  }

  const handleLineChange = (index, field, value) => {
    const updated = [...lines]
    updated[index][field] = value
    setLines(updated)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!warehouse) {
      showToast('Warehouse is required.', 'warning')
      return
    }

    if (!countDate) {
      showToast('Count Date is required.', 'warning')
      return
    }
    const todayStr = new Date().toISOString().split('T')[0]
    if (countDate > todayStr) {
      showToast('Count Date cannot be in the future.', 'warning')
      return
    }

    // Validate lines
    const validLines = []
    const itemIds = new Set()

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (!line.item_id) {
        showToast(`Row ${i + 1}: Item selection is required.`, 'warning')
        return
      }
      if (line.counted_quantity === '' || isNaN(line.counted_quantity) || Number(line.counted_quantity) < 0) {
        showToast(`Row ${i + 1}: Counted quantity must be a non-negative number.`, 'warning')
        return
      }
      if (itemIds.has(line.item_id)) {
        showToast(`Row ${i + 1}: Duplicate item selected.`, 'warning')
        return
      }
      itemIds.add(line.item_id)
      validLines.push({
        item_id: line.item_id,
        counted_quantity: Number(line.counted_quantity),
        remarks: line.remarks || undefined,
      })
    }

    if (validLines.length === 0) {
      showToast('At least 1 line item is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        warehouse_id: warehouse,
        count_date: countDate,
        remarks: remarks || undefined,
        lines: validLines,
      }
      const res = await physicalCountApi.create(payload)
      showToast('Physical Count created successfully.', 'success')
      onHide()
      if (onSubmitSuccess) {
        onSubmitSuccess(res?.data?.id || res?.id)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Physical Count.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered size="lg">
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting} className="border-bottom py-2.5">
          <Modal.Title className="fs-16 fw-semibold">Create Physical Count</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col md={6}>
              <UniversalSearchableDropdown
                {...warehouseField.dropdownProps}
                options={warehouseOptions}
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value)}
                label="Warehouse"
                placeholder="Select Warehouse"
                showIcon={false}
                required
              />
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Count Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={countDate}
                  onChange={(e) => setCountDate(e.target.value)}
                  required
                  max={new Date().toISOString().split('T')[0]}
                />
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

            <Col xs={12} className="mt-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold text-dark fs-14">Line Items</span>
                <AppButton
                  type="button"
                  variant="outline-primary"
                  size="sm"
                  onClick={handleAddLine}
                  className="d-inline-flex align-items-center gap-1"
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Line
                </AppButton>
              </div>

              <div className="table-responsive border rounded" style={{ maxHeight: '280px' }}>
                <Table className="align-middle mb-0" size="sm" hover>
                  <thead className="bg-light position-sticky top-0 text-muted fs-11 uppercase" style={{ zIndex: 1 }}>
                    <tr>
                      <th style={{ width: '35%' }} className="ps-3 py-2">Item <span className="text-danger">*</span></th>
                      <th style={{ width: '15%' }} className="py-2">Counted Qty <span className="text-danger">*</span></th>
                      <th style={{ width: '40%' }} className="py-2">Remarks</th>
                      <th style={{ width: '10%' }} className="text-center py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, index) => (
                      <tr key={index}>
                        <td className="ps-3 py-2" style={{ overflow: 'visible' }}>
                          <UniversalSearchableDropdown
                            {...itemField.dropdownProps}
                            options={itemOptions}
                            value={line.item_id}
                            onChange={(e) => handleLineChange(index, 'item_id', e.target.value)}
                            placeholder={warehouse ? 'Select Item' : 'Select a warehouse first'}
                            showIcon={false}
                            disabled={!warehouse}
                          />
                        </td>
                        <td className="py-2">
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            placeholder="0.000"
                            value={line.counted_quantity}
                            onChange={(e) => handleLineChange(index, 'counted_quantity', e.target.value)}
                            required
                          />
                        </td>
                        <td className="py-2">
                          <Form.Control
                            as="textarea"
                            rows={1}
                            placeholder="Remarks"
                            value={line.remarks}
                            onChange={(e) => handleLineChange(index, 'remarks', e.target.value)}
                          />
                        </td>
                        <td className="text-center py-2">
                          <AppButton
                            type="button"
                            variant="soft-danger"
                            size="sm"
                            onClick={() => handleRemoveLine(index)}
                            className="p-1 btn-icon"
                          >
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                          </AppButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2.5">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel={submitting ? 'Creating...' : 'Create'}
            primaryDisabled={submitting}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default PhysicalCountCreateModal
