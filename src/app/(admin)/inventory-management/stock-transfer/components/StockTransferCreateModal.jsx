
import useUtilsOptions from '@/hooks/useUtilsOptions'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { stockTransferApi } from '../utils/stockTransferApi'
import ModalActions from '@/components/modals/ModalActions'

export const StockTransferCreateModal = ({ show, onHide, companyId }) => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // Dropdowns options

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
      setTransferDate(new Date().toISOString().split('T')[0])
      setReason('')
      setRemarks('')
    }
  }, [show])


  // Warehouses carry project_id so a project store (needs a requisition) is told apart.
  const warehouseField = useUtilsOptions(stockTransferApi.getUtils, 'warehouses', {
    params: { company_id: companyId },
    enabled: !!show && !!companyId,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const warehouses = warehouseField.options
  const warehouseOptions = warehouses

  // A destination warehouse that belongs to a project requires an approved requisition.
  const destProjectId = useMemo(() => {
    const wh = warehouses.find((w) => String(w.id) === String(destinationWarehouse)) || warehouseField.optionOf(destinationWarehouse)
    return wh?.project_id || null
  }, [warehouses, destinationWarehouse])

  // Fulfillable requisitions once a project destination is chosen (paginated).
  useEffect(() => {
    setRequisitionId('')
  }, [destinationWarehouse])
  const requisitionField = useUtilsOptions(stockTransferApi.getUtils, 'requisitions', {
    params: { company_id: companyId, destination_warehouse_id: destinationWarehouse },
    enabled: !!show && !!companyId && !!destinationWarehouse && !!destProjectId,
    labelKey: (r) => r.requisition_no,
  })
  const requisitions = requisitionField.options

  const requisitionOptions = requisitions

  // A picked requisition dictates the source store (its from_store).
  useEffect(() => {
    if (!requisitionId) return
    const req = requisitions.find((r) => String(r.id) === String(requisitionId)) || requisitionField.optionOf(requisitionId)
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
                {...warehouseField.dropdownProps}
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
                  {...requisitionField.dropdownProps}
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
                {...warehouseField.dropdownProps}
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
                <UniversalDatePicker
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
          <ModalActions
            onCancel={onHide}
            cancelDisabled={submitting}
            primaryType="submit"
            primaryLabel={submitting ? 'Creating...' : 'Create'}
            primaryDisabled={submitting || isSameWarehouse || !destinationWarehouse || (destProjectId && !requisitionId) || !sourceWarehouse}
          />
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default StockTransferCreateModal
