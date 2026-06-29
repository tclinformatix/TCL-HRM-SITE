import React, { useState, useEffect } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import AppButton from '@/components/ui/AppButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { stockTransferApi } from '../utils/stockTransferApi'

export const StockTransferCreateModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // Dropdowns options
  const [warehouses, setWarehouses] = useState([])

  // Form states
  const [sourceWarehouse, setSourceWarehouse] = useState('')
  const [destinationWarehouse, setDestinationWarehouse] = useState('')
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().split('T')[0])
  const [reason, setReason] = useState('')
  const [remarks, setRemarks] = useState('')

  // Reset states on open
  useEffect(() => {
    if (show) {
      setSourceWarehouse('')
      setDestinationWarehouse('')
      setTransferDate(new Date().toISOString().split('T')[0])
      setReason('')
      setRemarks('')
    }
  }, [show])

  // Fetch warehouses filtered by company
  useEffect(() => {
    if (!show || !companyId) {
      setWarehouses([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId)
        setWarehouses(utils?.warehouses || [])
      } catch (err) {
        showToast(err.message || 'Failed to load warehouses', 'danger')
      }
    })()
  }, [show, companyId])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!sourceWarehouse) {
      showToast('Source Warehouse is required.', 'warning')
      return
    }
    if (!destinationWarehouse) {
      showToast('Destination Warehouse is required.', 'warning')
      return
    }
    if (String(sourceWarehouse) === String(destinationWarehouse)) {
      showToast('Source and Destination Warehouses must differ.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        source_warehouse_id: sourceWarehouse,
        destination_warehouse_id: destinationWarehouse,
        transfer_date: transferDate || undefined,
        reason: reason || undefined,
        remarks: remarks || undefined,
        lines: [],
      }
      const res = await stockTransferApi.create(payload)
      showToast('Stock Transfer created successfully.', 'success')
      onHide()
      if (res?.data?.id || res?.id) {
        router.push(`/inventory-management/stock-transfer/${res?.data?.id || res?.id}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Stock Transfer.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const isSameWarehouse = sourceWarehouse && destinationWarehouse && String(sourceWarehouse) === String(destinationWarehouse)

  return (
    <Modal show={show} onHide={() => !submitting && onHide()} backdrop="static" centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold">Create Stock Transfer</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Row className="gy-3">
            <Col xs={12}>
              <UniversalSearchableDropdown
                options={warehouseOptions}
                value={sourceWarehouse}
                onChange={(e) => setSourceWarehouse(e.target.value)}
                label="Source Warehouse"
                placeholder="Select Source Warehouse"
                showIcon={false}
                required
              />
            </Col>
            <Col xs={12}>
              <UniversalSearchableDropdown
                options={warehouseOptions}
                value={destinationWarehouse}
                onChange={(e) => setDestinationWarehouse(e.target.value)}
                label="Destination Warehouse"
                placeholder="Select Destination Warehouse"
                showIcon={false}
                required
              />
              {isSameWarehouse && (
                <div className="text-danger fs-11 mt-1">
                  Destination warehouse must be different from source warehouse.
                </div>
              )}
            </Col>
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Transfer Date</Form.Label>
                <Form.Control
                  type="date"
                  value={transferDate}
                  onChange={(e) => setTransferDate(e.target.value)}
                  required
                  max={new Date().toISOString().split('T')[0]}
                />
              </Form.Group>
            </Col>
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Reason</Form.Label>
                <Form.Control
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter reason for stock transfer"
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
            disabled={submitting || isSameWarehouse || !sourceWarehouse || !destinationWarehouse}
          >
            {submitting ? 'Creating...' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StockTransferCreateModal
