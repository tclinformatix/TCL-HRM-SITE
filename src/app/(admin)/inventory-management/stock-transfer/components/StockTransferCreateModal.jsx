import React, { useState, useEffect, useMemo } from 'react'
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
  const [requisitions, setRequisitions] = useState([])

  // Form states
  const [sourceWarehouse, setSourceWarehouse] = useState('')
  const [destinationWarehouse, setDestinationWarehouse] = useState('')
  const [requisitionId, setRequisitionId] = useState('')
  const [transferDate, setTransferDate] = useState(() => new Date().toISOString().split('T')[0])
  const [reason, setReason] = useState('')
  const [remarks, setRemarks] = useState('')

  // Reset states on open
  useEffect(() => {
    if (show) {
      setSourceWarehouse('')
      setDestinationWarehouse('')
      setRequisitionId('')
      setRequisitions([])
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

  // A destination warehouse that belongs to a project requires an approved requisition.
  const destProjectId = useMemo(() => {
    const wh = warehouses.find((w) => String(w.id) === String(destinationWarehouse))
    return wh?.project_id || null
  }, [warehouses, destinationWarehouse])

  // Load fulfillable requisitions once a project destination is chosen.
  useEffect(() => {
    setRequisitionId('')
    setRequisitions([])
    if (!show || !companyId || !destinationWarehouse || !destProjectId) return
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, '', '', {
          destinationWarehouseId: destinationWarehouse,
        })
        setRequisitions(utils?.requisitions || [])
      } catch (err) {
        showToast(err.message || 'Failed to load requisitions for the destination.', 'danger')
      }
    })()
  }, [show, companyId, destinationWarehouse, destProjectId])

  const requisitionOptions = useOpt(requisitions, 'id', (r) => r.requisition_no)

  // A picked requisition dictates the source store (its from_store).
  useEffect(() => {
    if (!requisitionId) return
    const req = requisitions.find((r) => String(r.id) === String(requisitionId))
    if (req?.from_store_id) setSourceWarehouse(String(req.from_store_id))
  }, [requisitionId, requisitions])

  const isSameWarehouse = sourceWarehouse && destinationWarehouse && String(sourceWarehouse) === String(destinationWarehouse)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!destinationWarehouse) {
      showToast('Destination Warehouse is required.', 'warning')
      return
    }
    if (destProjectId && !requisitionId) {
      showToast('This destination is a project store — an approved requisition is required.', 'warning')
      return
    }
    if (!sourceWarehouse) {
      showToast('Source Warehouse is required.', 'warning')
      return
    }
    if (isSameWarehouse) {
      showToast('Source and Destination Warehouses must differ.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      let res
      if (destProjectId && requisitionId) {
        // Governed path: source/dest/lines are seeded from the requisition server-side.
        res = await stockTransferApi.createFromRequisition({
          requisition_id: requisitionId,
          transfer_date: transferDate || undefined,
          reason: reason || undefined,
          remarks: remarks || undefined,
        })
      } else {
        res = await stockTransferApi.create({
          source_warehouse_id: sourceWarehouse,
          destination_warehouse_id: destinationWarehouse,
          transfer_date: transferDate || undefined,
          reason: reason || undefined,
          remarks: remarks || undefined,
          lines: [],
        })
      }
      // Surface the backend message so any "not in stock (skipped)" / "limited to
      // available stock" notes from the requisition seeding are shown to the user.
      showToast(res?.message || 'Stock Transfer created successfully.', 'success')
      onHide()
      const newId = res?.data?.id || res?.id
      if (newId) {
        router.push(`/inventory-management/stock-transfer/${newId}?company=${companyId}`)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Stock Transfer.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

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
                value={destinationWarehouse}
                onChange={(e) => setDestinationWarehouse(e.target.value)}
                label="Destination Warehouse"
                placeholder="Select Destination Warehouse"
                showIcon={false}
                required
              />
            </Col>

            {destProjectId && (
              <Col xs={12}>
                <UniversalSearchableDropdown
                  options={requisitionOptions}
                  value={requisitionId}
                  onChange={(e) => setRequisitionId(e.target.value)}
                  label="Approved Requisition"
                  placeholder={requisitions.length ? 'Select Requisition' : 'No open requisition for this store'}
                  showIcon={false}
                  required
                />
                <div className="text-muted fs-11 mt-1">
                  This destination belongs to a project, so the transfer must fulfil an approved
                  requisition. Source store and items are taken from the requisition.
                </div>
              </Col>
            )}

            <Col xs={12}>
              <UniversalSearchableDropdown
                options={warehouseOptions}
                value={sourceWarehouse}
                onChange={(e) => setSourceWarehouse(e.target.value)}
                label="Source Warehouse"
                placeholder="Select Source Warehouse"
                showIcon={false}
                required
                disabled={!!(destProjectId && requisitionId)}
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
            disabled={submitting || isSameWarehouse || !destinationWarehouse || (destProjectId && !requisitionId) || !sourceWarehouse}
          >
            {submitting ? 'Creating...' : 'Create'}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StockTransferCreateModal
