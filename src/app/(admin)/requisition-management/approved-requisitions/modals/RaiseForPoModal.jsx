'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Modal, Form, Alert } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { approvedRequisitionApi } from '../utils/approvedRequisitionApi'

const RaiseForPoModal = ({
  show = false,
  onHide = () => {},
  onSave = () => {},
  requisition = null,
  submitting = false,
  error = '',
  companyId = '',
}) => {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)
  const [modalData, setModalData] = useState(null)
  const [lineItems, setLineItems] = useState([])
  const [lineItemsLoading, setLineItemsLoading] = useState(false)
  const [selectedLineIds, setSelectedLineIds] = useState([])

  const selectAllRef = useRef(null)

  // Sync indeterminate state for Select All checkbox
  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectedLineIds.length > 0 && selectedLineIds.length < lineItems.length
    }
  }, [selectedLineIds, lineItems])

  // Reset form and fetch utils/line-items data when modal opens
  useEffect(() => {
    if (show) {
      setRemarks('')
      setModalData(null)
      setLineItems([])
      setSelectedLineIds([])
      if (requisition?.id) {
        const fetchModalData = async () => {
          setLoading(true)
          try {
            const activeCompanyId = companyId || requisition?.company_id || requisition?.company || null
            const data = await approvedRequisitionApi.getManagementUtils(activeCompanyId, requisition.id)
            setModalData(data)
          } catch (err) {
            console.error('Failed to fetch requisition management utils for modal:', err)
          } finally {
            setLoading(false)
          }
        }

        const fetchLineItems = async () => {
          setLineItemsLoading(true)
          try {
            const data = await approvedRequisitionApi.getLineItems(requisition.id)
            const items = data.items || []
            setLineItems(items)
            setSelectedLineIds(items.map(item => item.id))
          } catch (err) {
            console.error('Failed to fetch line items for modal:', err)
          } finally {
            setLineItemsLoading(false)
          }
        }

        fetchModalData()
        fetchLineItems()
      }
    }
  }, [show, requisition?.id, companyId])

  const selectedTotalAmount = useMemo(() => {
    return lineItems
      .filter(item => selectedLineIds.includes(item.id))
      .reduce((sum, item) => sum + Number(item.line_total || 0), 0)
  }, [lineItems, selectedLineIds])

  const resolvedProjectName = useMemo(() => {
    if (requisition?.project_name) return requisition.project_name
    if (!modalData?.projects || !requisition?.project) return ''
    const match = modalData.projects.find(p => p.project_code === requisition.project)
    return match ? match.project_name : ''
  }, [requisition, modalData])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!requisition?.id) return
    if (selectedLineIds.length === 0) return

    const isAllSelected = lineItems.length > 0 && selectedLineIds.length === lineItems.length
    onSave({
      requisition_id: requisition.id,
      raise_entire: isAllSelected,
      line_item_ids: isAllSelected ? [] : selectedLineIds,
      remarks,
    })
  }

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton className="border-0 pb-0">
        <Modal.Title className="fs-18 text-primary d-flex align-items-center gap-2">
          <IconifyIcon icon="solar:cart-large-bold-duotone" className="fs-22 text-primary" />
          Raise Requisition for PO
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body className="pt-2">
          {error && <Alert variant="danger" className="py-2 small">{error}</Alert>}

          <p className="text-muted mb-3 fs-13">
            You are raising the entire requisition for a Purchase Order. This action will initiate the procurement workflow for the items.
          </p>

          <div className="bg-light p-3 rounded mb-3 border">
            <div className="d-flex justify-content-between mb-1.5 fs-13">
              <span className="text-muted">Requisition No:</span>
              <span className="fw-semibold text-dark">{requisition?.requisition_no || '—'}</span>
            </div>
            <div className="d-flex justify-content-between mb-1.5 fs-13">
              <span className="text-muted">Project Name:</span>
              <span className="fw-medium text-dark text-end" style={{ maxWidth: '70%' }}>
                {loading ? (
                  <span className="spinner-border spinner-border-sm text-muted" role="status" aria-hidden="true" />
                ) : (
                  resolvedProjectName || requisition?.project_name || '—'
                )}
              </span>
            </div>
            <div className="d-flex justify-content-between mb-1.5 fs-13">
              <span className="text-muted">Total Amount (Requisition):</span>
              <span className="fw-medium text-dark">
                ৳{requisition?.total_amount ? Number(requisition.total_amount).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}
              </span>
            </div>
            <div className="d-flex justify-content-between fs-13">
              <span className="text-muted">Total Amount (Selected Items):</span>
              <span className="fw-semibold text-primary">
                ৳{selectedTotalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <div className="mb-3">
            <Form.Label className="fw-semibold fs-13 text-dark mb-1">Requisition Line Items</Form.Label>
            {lineItemsLoading ? (
              <div className="text-center py-4 text-muted border rounded fs-13 bg-light">
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                Loading line items...
              </div>
            ) : lineItems.length > 0 ? (
              <div className="table-responsive border rounded bg-white" style={{ maxHeight: '220px', overflowY: 'auto' }}>
                <table className="table table-sm table-hover mb-0 fs-12">
                  <thead className="table-light sticky-top" style={{ zIndex: 1 }}>
                    <tr>
                      <th className="text-center" style={{ width: 40 }}>
                        <input
                          type="checkbox"
                          ref={selectAllRef}
                          className="form-check-input"
                          checked={lineItems.length > 0 && selectedLineIds.length === lineItems.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedLineIds(lineItems.map(item => item.id))
                            } else {
                              setSelectedLineIds([])
                            }
                          }}
                        />
                      </th>
                      <th className="text-muted ps-2" style={{ width: 40 }}>#</th>
                      <th>Item Name</th>
                      <th className="text-end" style={{ width: 100 }}>Requisition Quantity</th>
                      <th className="text-end" style={{ width: 110 }}>Unit Price</th>
                      <th className="text-end pe-2" style={{ width: 120 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, idx) => (
                      <tr key={item.id || idx} style={{ verticalAlign: 'middle' }}>
                        <td className="text-center">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={selectedLineIds.includes(item.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedLineIds(prev => [...prev, item.id])
                              } else {
                                setSelectedLineIds(prev => prev.filter(id => id !== item.id))
                              }
                            }}
                          />
                        </td>
                        <td className="text-muted ps-2">{idx + 1}</td>
                        <td className="fw-medium text-dark text-wrap">{item.item_name || '—'}</td>
                        <td className="text-end text-nowrap">{item.requisition_quantity ?? '0'} </td>
                        <td className="text-end text-nowrap">৳{item.unit_price ? Number(item.unit_price).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}</td>
                        <td className="text-end pe-2 fw-semibold text-nowrap">৳{item.line_total ? Number(item.line_total).toLocaleString('en-US', { minimumFractionDigits: 2 }) : '0.00'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-4 text-muted border rounded fs-13 bg-light">
                No items found for this requisition.
              </div>
            )}
          </div>

          <Form.Group className="mb-3" controlId="raiseForPoRemarks">
            <Form.Label className="fw-semibold fs-13 text-dark">Remarks</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Enter remarks..."
              className="fs-13"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0">
          <AppButton variant="light" size="sm" onClick={onHide} disabled={submitting}>
            Cancel
          </AppButton>
          <AppButton variant="primary" size="sm" type="submit" disabled={submitting || selectedLineIds.length === 0} className="d-inline-flex align-items-center justify-content-center gap-1">
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm" />
                Raising...
              </>
            ) : (
              <>
                <IconifyIcon icon="solar:file-send-broken" className="fs-16" />
                Raise for PO
              </>
            )}
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default RaiseForPoModal
