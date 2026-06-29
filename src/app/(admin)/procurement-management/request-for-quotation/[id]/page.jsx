'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Spinner, Form } from 'react-bootstrap'
import Button from '@/components/AppButton'
import ModelHistoryButton from '@/components/ModelHistoryButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/SearchableCheckboxList'
import TableView from '@/components/TableView'
import { useModal } from '@/hooks/useModalView'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import { rfqApi } from '../utils/rfqApi'
import RfqStatusHistoryModal from '../components/RfqStatusHistoryModal'
import { useRfqDetailTableConfig } from '../hooks/useRfqDetailTableConfig'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'

const DetailCodeLink = ({ href, children, title }) => {
  if (!href) {
    return <span className="text-dark fw-semibold font-monospace">{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-14 text-decoration-none"
      title={title}
    >
      {children || '—'}
    </a>
  )
}

const RfqDetailsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const companyId = searchParams.get('company_id') || ''

  const {
    permissions: bulkPermissions,
    loading: permissionsLoading,
  } = useBulkPagePermissions({
    'request-for-quotation': ['view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'cancel', 'publish'],
    'request-for-quotation-line-items': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  }, companyId)

  const can = useMemo(
    () => ({
      view: bulkPermissions['request-for-quotation']?.['view'] || false,
      update: bulkPermissions['request-for-quotation']?.['update'] || false,
      auditView: bulkPermissions['request-for-quotation']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['request-for-quotation']?.['audit-view-model'] || false,
      cancel: bulkPermissions['request-for-quotation']?.['cancel'] || false,
      publish: bulkPermissions['request-for-quotation']?.['publish'] || false,
    }),
    [bulkPermissions]
  )

  const lineItemCan = useMemo(
    () => ({
      view: bulkPermissions['request-for-quotation-line-items']?.['view'] || false,
      create: bulkPermissions['request-for-quotation-line-items']?.['create'] || false,
      update: bulkPermissions['request-for-quotation-line-items']?.['update'] || false,
      delete: bulkPermissions['request-for-quotation-line-items']?.['delete'] || false,
      auditView: bulkPermissions['request-for-quotation-line-items']?.['audit-view'] || false,
      auditViewModel: bulkPermissions['request-for-quotation-line-items']?.['audit-view-model'] || false,
    }),
    [bulkPermissions]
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
  const editConfirmModal = useModal()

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

  // Handle select all / deselect all suppliers
  const handleSelectAllSuppliers = useCallback((supplierIds, select) => {
    setEditSelectedSupplierIds((prev) => {
      if (select) {
        const unique = new Set([...prev, ...supplierIds])
        return Array.from(unique)
      } else {
        return prev.filter((id) => !supplierIds.includes(id))
      }
    })
  }, [])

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
  const canEdit = lineItemCan.update && isEditable
  const canPublish = record?.can_publish && can.publish
  const canCancel = record?.can_cancel && can.cancel
  const sourceDocumentCode = record?.raised_requisition_for_po_code || (record?.po_id ? record?.po_no : record?.requisition_no)
  const sourceDocumentHref = record?.raised_requisition_for_po_pk
    ? `/requisition-management/requisition-details/${record.raised_requisition_for_po_pk}`
    : ''

  const items = useMemo(() => {
    if (!record) return []
    return record.line_items || []
  }, [record])

  const { columns, actions: tableActions } = useRfqDetailTableConfig({
    editingLineId,
    editLineQty,
    setEditLineQty,
    editLineDesc,
    setEditLineDesc,
    submitting,
    canEdit,
    can: lineItemCan,
    handleSaveLine,
    handleCancelEditLine,
    handleStartEditLine,
    setHistoryLineItemId,
    lineItemHistoryModal,
  })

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
        <PageTitle title="RFQ Details" />

        <DetailsPageHeader
          title={
            <div className="d-flex align-items-center gap-2">
              <span className="font-monospace">{record?.rfq_no || 'RFQ'}</span>
              {getStatusBadge(record?.status)}
            </div>
          }
          subTitle={record?.po_id ? `Source PO: ${record.po_no || '—'}` : `Source Requisition: ${sourceDocumentCode || '—'}`}
          onBack={() => {
            const fromPage = searchParams.get('from')
            const sourceId = searchParams.get('source_id')
            if (fromPage === 'po' && sourceId) {
              router.push(`/procurement-management/purchase-order/${sourceId}?company_id=${companyId}`)
            } else if (fromPage === 'raised' && sourceId) {
              router.push(`/procurement-management/raised-requisitions-for-purchase/${sourceId}?company_id=${companyId}`)
            } else {
              router.push(`/procurement-management/request-for-quotation?company_id=${companyId}`)
            }
          }}
          isEditing={editMode}
          setIsEditing={setEditMode}
          canUpdate={canEdit}
          editLabel="Edit Details"
          submitting={submitting}
          onSubmitEdit={editConfirmModal.show}
          onCancelEdit={() => {
            setEditMode(false)
          }}
          canHistory={can.auditView}
          historyFetchData={() => rfqApi.getHistory(id)}
          historyModelName={`RFQ: ${record?.rfq_no || ''}`}
          extraActions={
            <>
              {canPublish && (
                <Button
                  variant="success"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={publishModal.show}
                >
                  <IconifyIcon icon="solar:check-circle-broken" className="fs-16" />
                  <span>Publish</span>
                </Button>
              )}
              {canCancel && (
                <Button
                  variant="danger"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={cancelModal.show}
                >
                  <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                  <span>Cancel</span>
                </Button>
              )}
              {can.auditView && (
                <Button
                  variant="info"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1"
                  onClick={statusHistoryModal.show}
                >
                  <IconifyIcon icon="solar:document-bold-duotone" className="fs-16" />
                  <span>Status History</span>
                </Button>
              )}
            </>
          }
        />

        {record && (
          <Row className="gy-3">


            {/* Overview Card */}
            <Col xs={12}>
              <DetailsCard
                title="RFQ Overview"
                isEditing={editMode}
                editContent={
                  <Row className="gy-3">
                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">RFQ Number</Form.Label>
                        <Form.Control
                          type="text"
                          value={record.rfq_no || ''}
                          disabled
                        />
                      </Form.Group>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <Form.Group>
                        <Form.Label className="fw-semibold text-muted small">Source Type / Document</Form.Label>
                        <Form.Control
                          type="text"
                          value={
                            record.po_id
                              ? `Purchase Order: ${record.po_no || '—'}`
                              : `Requisition: ${sourceDocumentCode || '—'}`
                          }
                          disabled
                        />
                      </Form.Group>
                    </Col>

                    {/* Updatable Fields */}
                    <Col xl={3} lg={4} sm={6}>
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
                        <Col xl={3} lg={4} sm={6}>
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

                        <Col xl={3} lg={4} sm={6}>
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

                    <Col xl={3} lg={4} sm={6}>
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
                        onSelectAll={handleSelectAllSuppliers}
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
                }
              >
                <DetailsField label="RFQ Number" value={record.rfq_no} fontMonospace />
                <DetailsField label="Source Type" value={record.po_id ? 'Purchase Order' : 'Requisition'} />
                <DetailsField label="Source Document">
                  <DetailCodeLink href={sourceDocumentHref} title="Click to view Requisition Details">
                    {sourceDocumentCode || '—'}
                  </DetailCodeLink>
                </DetailsField>
                <DetailsField
                  label="Deadline"
                  value={record.deadline ? new Date(record.deadline).toLocaleDateString('en-GB') : '—'}
                  fontMonospace
                />
                {record.po_id && (
                  <>
                    <DetailsField
                      label="Item Required Delivery Date"
                      value={record.item_required_delivery_date ? new Date(record.item_required_delivery_date).toLocaleDateString('en-GB') : '—'}
                      fontMonospace
                    />
                    <DetailsField label="Terms & Conditions ID" value={record.terms_and_conditions_id} fontMonospace />
                  </>
                )}
                <DetailsField label="Delivery Location" value={record.delivery_location} />
                <DetailsField label="Created By">
                  <span className="text-dark fw-medium">
                    {record.created_by_name || '—'}{' '}
                    <span className="text-muted small font-monospace">({record.created_by || '—'})</span>
                  </span>
                </DetailsField>
                <DetailsField
                  label="Created At"
                  value={record.created_at ? new Date(record.created_at).toLocaleString('en-GB') : '—'}
                  fontMonospace
                />
                {record.last_updated_by && (
                  <>
                    <DetailsField label="Last Updated By">
                      <span className="text-dark fw-medium">
                        {record.last_updated_by_name || '—'}{' '}
                        <span className="text-muted small font-monospace">({record.last_updated_by || '—'})</span>
                      </span>
                    </DetailsField>
                    <DetailsField
                      label="Last Updated At"
                      value={record.last_updated_at ? new Date(record.last_updated_at).toLocaleString('en-GB') : '—'}
                      fontMonospace
                    />
                  </>
                )}
                <DetailsField label="Notes" value={record.notes} xl={12} lg={12} sm={12} />
                <DetailsField label="Selected Suppliers" xl={12} lg={12} sm={12}>
                  <div className="d-flex flex-wrap gap-2">
                    {Array.isArray(record.selected_suppliers_info) && record.selected_suppliers_info.length > 0 ? (
                      record.selected_suppliers_info.map((s) => (
                        <Badge key={s.id} bg="primary-subtle" className="text-primary border border-primary-subtle fs-12 py-1 px-2">
                          <IconifyIcon icon="solar:user-broken" className="me-1 align-middle" />
                          <span className="align-middle">{s.supplier_name}</span>
                          {s.supplier_code && <span className="align-middle text-muted small ms-1 font-monospace">({s.supplier_code})</span>}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted small">No suppliers selected.</span>
                    )}
                  </div>
                </DetailsField>
              </DetailsCard>
            </Col>

            {/* Line Items Table Section */}
            {lineItemCan.view && (
              <Col xs={12}>
                <Card className="border shadow-none">
                  <CardBody className="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                      <h5 className="card-title text-dark mb-0 fw-semibold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:list-arrow-down-broken" className="text-primary fs-20" />
                        Line Items ({items.length})
                      </h5>
                      <ModelHistoryButton
                        show={lineItemCan.auditViewModel}
                        size="sm"
                        className="d-inline-flex align-items-center text-nowrap"
                        onClick={lineItemModelHistoryModal.show}
                      >
                        Model History
                      </ModelHistoryButton>
                    </div>
                    <TableView
                      data={items}
                      columns={columns}
                      actions={tableActions}
                      showSerial={false}
                      bordered={true}
                      emptyText="No line items found for this RFQ."
                    />
                  </CardBody>
                </Card>
              </Col>
            )}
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

        <ActionConfirmModal
          show={editConfirmModal.open}
          onHide={editConfirmModal.hide}
          actionName="Save Changes"
          variant="primary"
          icon="solar:diskette-broken"
          message="Are you sure you want to save the changes made to the Request For Quotation details?"
          onConfirm={async () => {
            editConfirmModal.hide()
            await handleSaveAllChanges()
          }}
          submitting={submitting}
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
          show={lineItemHistoryModal.open && !!historyLineItemId}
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
