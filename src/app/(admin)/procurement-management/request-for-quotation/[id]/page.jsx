'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Spinner, Form, Table } from 'react-bootstrap'
import Button from '@/components/AppButton'
import BackButton from '@/components/BackButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/SearchableCheckboxList'
import { useModal } from '@/hooks/useModalView'
import { usePagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { rfqApi } from '../utils/rfqApi'
import RfqStatusHistoryModal from '../components/RfqStatusHistoryModal'

const RfqDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  // Permissions setup
  const {
    loading: permissionsLoading,
    hasPermission,
  } = usePagePermissions('request-for-quotation', ['view', 'create', 'update', 'audit-view', 'submit', 'cancel', 'publish'])

  const can = useMemo(
    () => ({
      view: hasPermission('view'),
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
      cancel: hasPermission('cancel'),
      publish: hasPermission('publish'),
    }),
    [hasPermission]
  )

  // State Management
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)

  // Updatable states
  const [editNotes, setEditNotes] = useState('')
  const [editDeliveryLocation, setEditDeliveryLocation] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const [editItemRequiredDeliveryDate, setEditItemRequiredDeliveryDate] = useState('')
  const [editTermsAndConditionsId, setEditTermsAndConditionsId] = useState('')
  const [editSelectedSupplierIds, setEditSelectedSupplierIds] = useState([])

  // Options states for dropdowns
  const [suppliers, setSuppliers] = useState([])
  const [termsOptions, setTermsOptions] = useState([])

  // Format suppliers for SearchableCheckboxList
  const supplierItems = useMemo(() => {
    return suppliers.map((sup) => ({
      id: String(sup.id),
      name: sup.supplier_name,
      subtitle: sup.supplier_code ? `Code: ${sup.supplier_code}` : 'Supplier',
    }))
  }, [suppliers])

  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Modals state
  const historyModal = useModal()
  const statusHistoryModal = useModal()
  const publishModal = useModal()
  const cancelModal = useModal()
  const lineItemHistoryModal = useModal()
  const lineItemModelHistoryModal = useModal()

  const [historyLineItemId, setHistoryLineItemId] = useState(null)
  const [editingLineId, setEditingLineId] = useState(null)
  const [editLineQty, setEditLineQty] = useState('')
  const [editLineDesc, setEditLineDesc] = useState('')

  // Fetch RFQ details
  const fetchDetails = useCallback(async (showPageLoader = true) => {
    if (!id) return
    if (showPageLoader) {
      setLoading(true)
    }
    try {
      const res = await rfqApi.getDetails(id)
      const data = res?.data || res
      setRecord(data)
    } catch (err) {
      showToast(err.message || 'Failed to load RFQ details.', 'danger')
    } finally {
      if (showPageLoader) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    fetchDetails()
  }, [fetchDetails])

  // Active company ID derived from props or record
  const activeCompanyId = companyId || record?.company_id || record?.company || ''

  // Toggle edit mode and load current values
  const handleStartEdit = () => {
    if (!record) return
    setEditNotes(record.notes || '')
    setEditDeliveryLocation(record.delivery_location || '')
    setEditDeadline(record.deadline || '')
    setEditItemRequiredDeliveryDate(record.item_required_delivery_date || '')
    setEditTermsAndConditionsId(record.terms_and_conditions_id ? String(record.terms_and_conditions_id) : '')
    
    const initialSuppliers = Array.isArray(record.selected_suppliers_info)
      ? record.selected_suppliers_info.map((s) => String(s.id))
      : []
    setEditSelectedSupplierIds(initialSuppliers)

    // Lazily fetch edit configurations only when starting edit
    if (activeCompanyId) {
      rfqApi
        .getUtils({ company_id: activeCompanyId })
        .then((data) => {
          // Map suppliers
          const rawSuppliers = data?.suppliers || []
          setSuppliers(rawSuppliers)

          // Map terms and conditions
          const rawTerms = data?.terms_and_conditions || []
          setTermsOptions(
            rawTerms.map((t) => ({
              value: String(t.id),
              label: t.title || t.name,
            }))
          )
        })
        .catch((err) => {
          console.error('Failed to load edit configurations:', err)
        })
    }

    setEditMode(true)
  }

  // Toggle supplier checkbox state
  const toggleSupplier = (supplierId) => {
    setEditSelectedSupplierIds((prev) => {
      const sId = String(supplierId)
      if (prev.includes(sId)) {
        return prev.filter((id) => id !== sId)
      } else {
        return [...prev, sId]
      }
    })
  }

  const handleStartEditLine = (item) => {
    setEditingLineId(item.id)
    setEditLineQty(String(item.quantity || ''))
    setEditLineDesc(item.description || '')
  }

  const handleCancelEditLine = () => {
    setEditingLineId(null)
    setEditLineQty('')
    setEditLineDesc('')
  }

  const handleSaveLine = async (lineId) => {
    if (!editLineQty || Number(editLineQty) <= 0) {
      showToast('Quantity must be greater than zero.', 'danger')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        quantity: Number(editLineQty).toFixed(3),
        description: editLineDesc || '',
      }
      await rfqApi.updateLineItem(lineId, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineId(null)
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Save changes handler
  const handleSaveAllChanges = useCallback(async () => {
    if (!editDeadline) {
      showToast('Deadline date is required.', 'danger')
      return
    }
    if (!editDeliveryLocation || !editDeliveryLocation.trim()) {
      showToast('Delivery Location is required.', 'danger')
      return
    }
    if (!editSelectedSupplierIds || editSelectedSupplierIds.length === 0) {
      showToast('At least one supplier must be selected.', 'danger')
      return
    }

    const today = new Date().toISOString().split('T')[0]
    if (editDeadline < today) {
      showToast('Deadline date cannot be in the past.', 'danger')
      return
    }

    if (record?.po_id) {
      if (!editTermsAndConditionsId) {
        showToast('Terms and conditions template is required.', 'danger')
        return
      }
      if (!editItemRequiredDeliveryDate) {
        showToast('Item Required Delivery Date is required.', 'danger')
        return
      }
      if (editItemRequiredDeliveryDate < today) {
        showToast('Item Required Delivery Date cannot be in the past.', 'danger')
        return
      }
    }

    setSubmitting(true)
    try {
      const payload = {
        notes: editNotes || null,
        delivery_location: editDeliveryLocation,
        deadline: editDeadline,
        selected_supplier_ids: editSelectedSupplierIds,
        item_required_delivery_date: record?.po_id ? editItemRequiredDeliveryDate : null,
        terms_and_conditions_id: record?.po_id ? Number(editTermsAndConditionsId) : null,
      }
      const res = await rfqApi.update(id, payload)
      const updated = res?.data || res
      setRecord(updated)
      setEditMode(false)
      showToast('RFQ updated successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to update RFQ.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }, [id, editNotes, editDeliveryLocation, editDeadline, editItemRequiredDeliveryDate, editTermsAndConditionsId, editSelectedSupplierIds, record, fetchDetails])

  // Publish action handler
  const handlePublishConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      const res = await rfqApi.publish(id)
      const updated = res?.data || res
      setRecord(updated)
      publishModal.hide()
      showToast('RFQ published successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to publish RFQ.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, publishModal, fetchDetails])

  // Cancel action handler
  const handleCancelConfirm = useCallback(async () => {
    setActionLoading(true)
    try {
      const res = await rfqApi.cancel(id)
      const updated = res?.data || res
      setRecord(updated)
      cancelModal.hide()
      showToast('RFQ cancelled successfully.', 'success')
      fetchDetails(false)
    } catch (err) {
      showToast(err.message || 'Failed to cancel RFQ.', 'danger')
    } finally {
      setActionLoading(false)
    }
  }, [id, cancelModal, fetchDetails])

  const getStatusBadge = (statusValue) => {
    const text = record?.status_display || statusValue || '—'
    let bgVariant = 'secondary'
    
    if (statusValue === 'PUBLISHED') bgVariant = 'success'
    else if (statusValue === 'CANCELLED') bgVariant = 'danger'
    else if (statusValue === 'DRAFT') bgVariant = 'secondary'

    return (
      <Badge bg={bgVariant} className="fw-semibold">
        {text}
      </Badge>
    )
  }

  // Derived variables
  const isEditable = record?.status === 'DRAFT'
  const canEdit = can.update && isEditable
  const canPublish = record?.can_publish && can.publish
  const canCancel = record?.can_cancel && can.cancel

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  if (permissionsLoading || loading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="RFQ Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="request-for-quotation" requiredAction="view">
      <>
        {/* Title area */}
        <PageTitle subName="Procurement" title="RFQ Details" />

        {/* Toolbar Header Row */}
        <Row className="mb-3">
          <Col xl={12}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-3 flex-nowrap">
                <BackButton
                  onClick={() => {
                    router.push(`/procurement-management/request-for-quotation?company_id=${companyId}`)
                  }}
                />
                <div>
                  <h5 className="mb-0 font-monospace">
                    {record?.rfq_no || 'RFQ'}
                  </h5>
                  <div className="mt-1">{getStatusBadge(record?.status)}</div>
                </div>
              </div>

              <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
                {!editMode && (
                  <>
                    {canEdit && (
                      <Button
                        variant="warning"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={handleStartEdit}
                      >
                        <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                        Edit Details
                      </Button>
                    )}
                    {canPublish && (
                      <Button
                        variant="success"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={publishModal.show}
                      >
                        <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                        Publish
                      </Button>
                    )}
                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={cancelModal.show}
                      >
                        <IconifyIcon icon="solar:close-circle-broken" className="me-1" />
                        Cancel
                      </Button>
                    )}
                    {can.auditView && (
                      <>
                        <Button
                          variant="info"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={statusHistoryModal.show}
                        >
                          <IconifyIcon icon="solar:document-bold-duotone" className="me-1" />
                          Status History
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="d-inline-flex align-items-center text-nowrap"
                          onClick={historyModal.show}
                        >
                          <IconifyIcon icon="solar:history-broken" className="me-1" />
                          History
                        </Button>
                      </>
                    )}
                  </>
                )}

                {editMode && (
                  <>
                    <Button
                      variant="light"
                      size="sm"
                      onClick={() => {
                        setEditMode(false)
                      }}
                      disabled={submitting}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={handleSaveAllChanges}
                      disabled={submitting || !editDeadline || !editDeliveryLocation.trim() || editSelectedSupplierIds.length === 0}
                    >
                      {submitting ? (
                        <Spinner animation="border" size="sm" className="me-1" />
                      ) : (
                        <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                      )}
                      Save Changes
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {record && (
          <Row className="gy-4">
            {/* Info Cards */}
            <Col xs={12}>
              <Card className="border shadow-none h-100">
                <CardBody className="p-4">
                  <h5 className="card-title text-dark mb-4 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:info-circle-broken" className="text-primary fs-20" />
                    RFQ Overview
                  </h5>

                  {editMode ? (
                    <Row className="gy-3">
                      <Col sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">RFQ Number</Form.Label>
                          <Form.Control
                            type="text"
                            value={record.rfq_no || ''}
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      <Col sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold text-muted small">Source Type / Document</Form.Label>
                          <Form.Control
                            type="text"
                            value={
                              record.po_id
                                ? `Purchase Order: ${record.po_no || '—'}`
                                : `Requisition: ${record.requisition_no || '—'}`
                            }
                            disabled
                          />
                        </Form.Group>
                      </Col>

                      {/* Updatable Fields */}
                      <Col sm={6}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Deadline <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="date"
                            value={editDeadline}
                            onChange={(e) => setEditDeadline(e.target.value)}
                            required
                            min={new Date().toISOString().split('T')[0]}
                          />
                        </Form.Group>
                      </Col>

                      {record?.po_id && (
                        <>
                          <Col sm={6}>
                            <Form.Group>
                              <Form.Label className="fw-semibold small">Item Required Delivery Date <span className="text-danger">*</span></Form.Label>
                              <Form.Control
                                type="date"
                                value={editItemRequiredDeliveryDate}
                                onChange={(e) => setEditItemRequiredDeliveryDate(e.target.value)}
                                required
                                min={new Date().toISOString().split('T')[0]}
                              />
                            </Form.Group>
                          </Col>

                          <Col sm={6}>
                            <Form.Group>
                              <UniversalSearchableDropdown
                                options={termsOptions}
                                value={editTermsAndConditionsId}
                                label="Terms & Conditions Template"
                                onChange={(e) => setEditTermsAndConditionsId(e.target.value)}
                                placeholder="Select Template..."
                                showIcon={false}
                                required
                              />
                            </Form.Group>
                          </Col>
                        </>
                      )}

                      <Col sm={record?.po_id ? 6 : 12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Delivery Location <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="text"
                            value={editDeliveryLocation}
                            onChange={(e) => setEditDeliveryLocation(e.target.value)}
                            required
                          />
                        </Form.Group>
                      </Col>

                      <Col xs={12}>
                        <SearchableCheckboxList
                          items={supplierItems}
                          selectedIds={editSelectedSupplierIds}
                          onToggle={toggleSupplier}
                          placeholder="Search suppliers by name or code..."
                          disabled={submitting}
                          label="Selected Suppliers"
                          required
                          emptyText="No suppliers available"
                          labelText={`Selected: ${editSelectedSupplierIds.length} supplier${editSelectedSupplierIds.length !== 1 ? 's' : ''}`}
                        />
                      </Col>

                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="fw-semibold small">Notes</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            placeholder="Enter notes..."
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  ) : (
                    <Row className="gy-3">
                      <Col sm={4}>
                        <span className="text-muted d-block small">RFQ Number</span>
                        <span className="fw-semibold font-monospace">{record.rfq_no || '—'}</span>
                      </Col>

                      <Col sm={4}>
                        <span className="text-muted d-block small">Source Type</span>
                        <span className="text-dark fw-medium">{record.po_id ? 'Purchase Order' : 'Requisition'}</span>
                      </Col>

                      <Col sm={4}>
                        <span className="text-muted d-block small">Source Document</span>
                        <span className="text-dark fw-semibold font-monospace">
                          {record.po_id ? record.po_no || '—' : record.requisition_no || '—'}
                        </span>
                      </Col>

                      <Col sm={4}>
                        <span className="text-muted d-block small">Deadline</span>
                        <span className="text-dark fw-medium">
                          {record.deadline ? new Date(record.deadline).toLocaleDateString('en-GB') : '—'}
                        </span>
                      </Col>

                      {record.po_id && (
                        <>
                          <Col sm={4}>
                            <span className="text-muted d-block small">Item Required Delivery Date</span>
                            <span className="text-dark fw-medium">
                              {record.item_required_delivery_date
                                ? new Date(record.item_required_delivery_date).toLocaleDateString('en-GB')
                                : '—'}
                            </span>
                          </Col>

                          <Col sm={4}>
                            <span className="text-muted d-block small">Terms & Conditions ID</span>
                            <span className="text-dark fw-medium">{record.terms_and_conditions_id || '—'}</span>
                          </Col>
                        </>
                      )}

                      <Col sm={record.po_id ? 12 : 4}>
                        <span className="text-muted d-block small">Delivery Location</span>
                        <span className="text-dark fw-medium">{record.delivery_location || '—'}</span>
                      </Col>

                      <Col sm={6}>
                        <span className="text-muted d-block small">Created By</span>
                        <span className="text-dark fw-medium">
                          {record.created_by_name || '—'} ({record.created_by || '—'})
                        </span>
                      </Col>

                      <Col sm={6}>
                        <span className="text-muted d-block small">Created At</span>
                        <span className="text-dark fw-medium">
                          {record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'}
                        </span>
                      </Col>

                      {record.last_updated_by && (
                        <>
                          <Col sm={6}>
                            <span className="text-muted d-block small">Last Updated By</span>
                            <span className="text-dark fw-medium">
                              {record.last_updated_by_name || '—'} ({record.last_updated_by || '—'})
                            </span>
                          </Col>

                          <Col sm={6}>
                            <span className="text-muted d-block small">Last Updated At</span>
                            <span className="text-dark fw-medium">
                              {record.last_updated_at ? new Date(record.last_updated_at).toLocaleString('en-GB') : '—'}
                            </span>
                          </Col>
                        </>
                      )}

                      <Col xs={12}>
                        <span className="text-muted d-block small">Notes</span>
                        <span className="text-dark fw-medium">{record.notes || '—'}</span>
                      </Col>

                      {/* Selected Suppliers */}
                      <Col xs={12}>
                        <span className="text-muted d-block small mb-1">Selected Suppliers</span>
                        <div className="d-flex flex-wrap gap-2">
                          {Array.isArray(record.selected_suppliers_info) && record.selected_suppliers_info.length > 0 ? (
                            record.selected_suppliers_info.map((s) => (
                              <Badge key={s.id} bg="primary-subtle" className="text-primary border border-primary-subtle fs-12 py-1 px-2">
                                <IconifyIcon icon="solar:user-broken" className="me-1 align-middle" />
                                <span className="align-middle">{s.supplier_name}</span>
                                {s.supplier_code && <span className="align-middle text-muted small ms-1">({s.supplier_code})</span>}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted small">No suppliers selected.</span>
                          )}
                        </div>
                      </Col>
                    </Row>
                  )}
                </CardBody>
              </Card>
            </Col>

            {/* Line Items Table Section */}
            <Col xs={12}>
              <Card className="border shadow-none">
                <CardBody className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                      Line Items ({items.length})
                    </h5>
                    {can.auditView && (
                      <Button
                        variant="soft-secondary"
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={lineItemModelHistoryModal.show}
                      >
                        <IconifyIcon icon="solar:history-broken" className="me-1" />
                        Model History
                      </Button>
                    )}
                  </div>
                  <div className="table-responsive">
                    <Table hover className="align-middle mb-0 table-nowrap">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: '80px' }}>Line No</th>
                          <th>SKU</th>
                          <th>Item Name</th>
                          <th>Quantity</th>
                          <th>Source Quantity</th>
                          <th>Source Type</th>
                          <th>Description</th>
                          {(canEdit || can.auditView) && <th style={{ width: '120px' }} className="text-center">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {items.length > 0 ? (
                          items.map((item) => {
                            const isEditing = editingLineId === item.id
                            return (
                              <tr key={item.id}>
                                <td className="fw-semibold text-dark">{item.line_no}</td>
                                <td className="font-monospace text-muted">{item.item_sku || '—'}</td>
                                <td className="fw-medium text-dark">{item.item_name || '—'}</td>
                                <td>
                                  {isEditing ? (
                                    <Form.Control
                                      type="number"
                                      step="0.001"
                                      min="0.001"
                                      size="sm"
                                      value={editLineQty}
                                      onChange={(e) => setEditLineQty(e.target.value)}
                                      disabled={submitting}
                                      style={{ width: '110px' }}
                                      required
                                    />
                                  ) : (
                                    <span className="fw-bold text-dark">{Number(item.quantity || 0).toFixed(3)}</span>
                                  )}
                                </td>
                                <td>
                                  <span className="text-muted">{Number(item.source_quantity || 0).toFixed(4)}</span>
                                </td>
                                <td>
                                  <Badge bg={item.source_type === 'REQUISITION' ? 'info' : 'secondary'} className="text-capitalize">
                                    {item.source_type?.toLowerCase() || '—'}
                                  </Badge>
                                </td>
                                <td>
                                  {isEditing ? (
                                    <Form.Control
                                      as="textarea"
                                      rows={1}
                                      size="sm"
                                      value={editLineDesc}
                                      onChange={(e) => setEditLineDesc(e.target.value)}
                                      disabled={submitting}
                                      placeholder="Enter description..."
                                    />
                                  ) : (
                                    <span className="text-muted">{item.description || '—'}</span>
                                  )}
                                </td>
                                {(canEdit || can.auditView) && (
                                  <td className="text-center">
                                    <div className="d-flex justify-content-center gap-1">
                                      {isEditing ? (
                                        <>
                                          <Button
                                            variant="success"
                                            size="xs"
                                            title="Save"
                                            onClick={() => handleSaveLine(item.id)}
                                            disabled={submitting}
                                            className="p-1 d-inline-flex align-items-center"
                                          >
                                            <IconifyIcon icon="solar:check-read-broken" className="fs-14" />
                                          </Button>
                                          <Button
                                            variant="danger"
                                            size="xs"
                                            title="Cancel"
                                            onClick={handleCancelEditLine}
                                            disabled={submitting}
                                            className="p-1 d-inline-flex align-items-center"
                                          >
                                            <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                                          </Button>
                                        </>
                                      ) : (
                                        <>
                                          {canEdit && (
                                            <Button
                                              variant="soft-warning"
                                              size="xs"
                                              title="Edit Line"
                                              onClick={() => handleStartEditLine(item)}
                                              className="p-1 d-inline-flex align-items-center"
                                            >
                                              <IconifyIcon icon="solar:pen-2-broken" className="fs-14" />
                                            </Button>
                                          )}
                                          {can.auditView && (
                                            <Button
                                              variant="soft-secondary"
                                              size="xs"
                                              title="Line Item History"
                                              onClick={() => {
                                                setHistoryLineItemId(item.id)
                                                lineItemHistoryModal.show()
                                              }}
                                              className="p-1 d-inline-flex align-items-center"
                                            >
                                              <IconifyIcon icon="solar:history-broken" className="fs-14" />
                                            </Button>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  </td>
                                )}
                              </tr>
                            )
                          })
                        ) : (
                          <tr>
                            <td colSpan={(canEdit || can.auditView) ? 8 : 7} className="text-center py-4 text-muted">
                              No line items found for this RFQ.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {/* Publish Confirm Modal */}
        <ActionConfirmModal
          show={publishModal.open}
          onHide={publishModal.hide}
          onConfirm={handlePublishConfirm}
          actionName="Publish"
          variant="success"
          icon="solar:check-circle-broken"
          message="Are you sure you want to publish this Request For Quotation? Once published, suppliers will be notified."
          submitting={actionLoading}
        />

        {/* Cancel Confirm Modal */}
        <ActionConfirmModal
          show={cancelModal.open}
          onHide={cancelModal.hide}
          onConfirm={handleCancelConfirm}
          actionName="Cancel"
          variant="danger"
          icon="solar:close-circle-broken"
          message="Are you sure you want to cancel this Request For Quotation? This action cannot be undone."
          submitting={actionLoading}
        />

        {/* Status History Modal */}
        <RfqStatusHistoryModal
          show={statusHistoryModal.open}
          onHide={statusHistoryModal.hide}
          rfqId={id}
          rfqNo={record?.rfq_no}
        />

        {/* History Modal */}
        <RecordHistoryModal
          show={historyModal.open}
          fetchData={() => rfqApi.getHistory(id)}
          onHide={historyModal.hide}
          modelName="RFQ Audit Logs"
        />

        {/* Line Item History Modal */}
        <RecordHistoryModal
          show={lineItemHistoryModal.open}
          fetchData={() => rfqApi.getLineItemHistory(historyLineItemId)}
          onHide={lineItemHistoryModal.hide}
          modelName="RFQ Line Item Audit Logs"
        />

        {/* Line Item Model History Modal */}
        <RecordHistoryModal
          show={lineItemModelHistoryModal.open}
          fetchData={() => rfqApi.getLineItemModelHistory()}
          onHide={lineItemModelHistoryModal.hide}
          modelName="RFQ Line Item Model Audit Logs"
        />
      </>
    </PageAccessGuard>
  )
}

export default RfqDetailsPage
