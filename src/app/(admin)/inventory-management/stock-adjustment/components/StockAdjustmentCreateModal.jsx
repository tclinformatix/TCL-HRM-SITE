
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import ModalActions from '@/components/modals/ModalActions'

export const StockAdjustmentCreateModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // Dropdown options
  const [reasonChoices, setReasonChoices] = useState({})

  // Form states
  const [warehouse, setWarehouse] = useState('')
  const [costCenter, setCostCenter] = useState('')
  const [adjustmentDate, setAdjustmentDate] = useState(() => new Date().toISOString().split('T')[0])
  const [reasonCode, setReasonCode] = useState('')
  const [reason, setReason] = useState('')
  const [remarks, setRemarks] = useState('')

  // Reset states on open
  useEffect(() => {
    if (show) {
      setWarehouse('')
      setCostCenter('')
      setAdjustmentDate(new Date().toISOString().split('T')[0])
      setReasonCode('')
      setReason('')
      setRemarks('')
    }
  }, [show])

  // Fetch warehouses/cost centers filtered by company
  useEffect(() => {
    if (!show || !companyId) {
      setReasonChoices({})
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils({ static: 'true' })
        setReasonChoices(utils?.stock_adjustment_reason || {})
      } catch (err) {
        showToast(err.message || 'Failed to load configuration data', 'danger')
      }
    })()
  }, [show, companyId])

  // Paginated, server-searchable pickers (stock-adjustment/utils keys)
  const warehouseField = useUtilsOptions(stockAdjustmentApi.getUtils, 'warehouses', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const costCenterField = useUtilsOptions(stockAdjustmentApi.getUtils, 'cost_centers', {
    params: { company_id: companyId }, enabled: !!show && !!companyId,
    labelKey: 'cost_center_name', searchParam: 'cost_center_search',
  })
  const warehouseOptions = warehouseField.options
  const costCenterOptions = costCenterField.options
  const reasonOptions = useMemo(
    () => Object.entries(reasonChoices).map(([value, label]) => ({ value, label })),
    [reasonChoices]
  )

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!warehouse) {
      showToast('Warehouse is required.', 'warning')
      return
    }
    if (!reasonCode) {
      showToast('Reason category is required.', 'warning')
      return
    }
    if (!reason) {
      showToast('Reason details are required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        warehouse_id: warehouse,
        cost_center_id: costCenter || undefined,
        adjustment_date: adjustmentDate || undefined,
        reason_code: reasonCode,
        reason: reason,
        remarks: remarks || undefined,
        lines: [],
      }
      const res = await stockAdjustmentApi.create(payload)
      showToast('Stock Adjustment created successfully.', 'success')
      onHide()
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/stock-adjustment/${res?.data?.id || res?.id}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Stock Adjustment.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create Stock Adjustment</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12}>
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
            <Col xs={12}>
              <UniversalSearchableDropdown
                {...costCenterField.dropdownProps}
                options={costCenterOptions}
                value={costCenter}
                onChange={(e) => setCostCenter(e.target.value)}
                label="Cost Center (Optional initially)"
                placeholder="Select Cost Center"
                showIcon={false}
              />
            </Col>
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Adjustment Date <span className="text-danger">*</span></Form.Label>
                <UniversalDatePicker
                  type="date"
                  value={adjustmentDate}
                  onChange={(e) => setAdjustmentDate(e.target.value)}
                  required
                  max={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <UniversalSearchableDropdown
                options={reasonOptions}
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                label="Reason Category"
                placeholder="Select Reason Category"
                showIcon={false}
                required
              />
              <div className="fs-11 text-muted mt-1">
                Drives the loss/gain account this adjustment posts to. Loss reasons (theft,
                damage, expiry…) may only write stock off.
              </div>
            </Col>
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Reason Details <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="What happened? e.g. pilferage detected during night shift"
                  required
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
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel={submitting ? 'Creating...' : 'Create'}
            primaryDisabled={submitting || !warehouse || !reason}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StockAdjustmentCreateModal
