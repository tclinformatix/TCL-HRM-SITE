'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Card, CardBody, Col, Row, Badge, Form } from 'react-bootstrap'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import LoadingComponent from '@/components/ui/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import TableView from '@/components/table/TableView'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import { rfqApi } from '../utils/rfqApi'
import { buildSupplierItems, buildPlainSupplierItems } from '../utils/vendorMatch'
import { useRfqDetailTableConfig } from '../hooks/useRfqDetailTableConfig'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'

const DetailCodeLink = ({ href, children, title }) => {
  if (!href) {
    return <span className="text-dark fw-semibold font-monospace">{children || '—'}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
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

  // Permissions setup
  const { loading: rfqPermLoading, can } = useModulePermissions('request-for-quotation', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'submit',
    'cancel',
    'publish',
  ])

  const permissionsLoading = rfqPermLoading

  const lineItemCan = useMemo(() => ({
    view: can.view,
    create: can.update,
    update: can.update,
    delete: can.update,
    auditView: can.auditView,
    auditViewModel: can.auditViewModel,
  }), [can])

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

  // Vendors ranked by what they can deliver for THIS RFQ's line items.
  const [matchedSuppliers, setMatchedSuppliers] = useState(null)

  const supplierItems = useMemo(() => {
    if (matchedSuppliers) return buildSupplierItems(matchedSuppliers)
    return buildPlainSupplierItems(suppliers)
  }, [matchedSuppliers, suppliers])

  const [submitting, setSubmitting] = useState(false)

  // Modals state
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

  // Toggle edit mode and load current values dynamically
  useEffect(() => {
    if (editMode && record) {
      setEditNotes(record.notes || '')
      setEditDeliveryLocation(record.delivery_location || '')
      setEditDeadline(record.deadline || '')
      setEditItemRequiredDeliveryDate(record.item_required_delivery_date || '')
      setEditTermsAndConditionsId(record.terms_and_conditions_id ? String(record.terms_and_conditions_id) : '')

      const initialSuppliers = Array.isArray(record.selected_suppliers_info)
        ? record.selected_suppliers_info.map((s) => String(s.id))
        : []
      setEditSelectedSupplierIds(initialSuppliers)

      // Rank the supplier picker by who can actually deliver this RFQ's items.
      if (activeCompanyId && id) {
        rfqApi
          .getCapableVendors({ companyId: activeCompanyId, rfqId: id })
          .then((data) => setMatchedSuppliers(data?.suppliers || []))
          .catch(() => setMatchedSuppliers(null)) // non-fatal: fall back to the plain list
      }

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
    }
  }, [editMode, record, activeCompanyId])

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

  const sourceDocumentCode = record?.raised_requisition_for_po_code || (record?.po_id ? record?.po_no : record?.requisition_no)
  const sourceDocumentHref = record?.raised_requisition_for_po_pk
    ? `/procurement-management/raised-requisitions-for-purchase/${record.raised_requisition_for_po_pk}`
    : ''
  const requisitionHref = record?.requisition_pk
    ? `/requisition-management/requisition-details/${record.requisition_pk}`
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
          record={record}
          can={can}
          api={rfqApi}
          modelName="RFQ"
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
          submitting={submitting}
          onSubmitEdit={handleSaveAllChanges}
          confirmSave={true}
          saveConfirmMessage="Are you sure you want to save the changes made to the Request For Quotation details?"
          onCancelEdit={() => {
            setEditMode(false)
          }}
          onWorkflowSuccess={fetchDetails}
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
                    <DetailsFormField
                      label="RFQ Number"
                      type="text"
                      value={record.rfq_no || ''}
                      disabled
                      xl={3}
                      lg={4}
                      sm={6}
                    />

                    <DetailsFormField
                      label="Source Type / Document"
                      type="text"
                      value={
                        record.po_id
                          ? `Purchase Order: ${record.po_no || '—'}`
                          : `Requisition: ${sourceDocumentCode || '—'}`
                      }
                      disabled
                      xl={3}
                      lg={4}
                      sm={6}
                    />

                    {/* Updatable Fields */}
                    <DetailsFormField
                      label="Deadline"
                      required
                      type="date"
                      value={editDeadline}
                      onChange={(e) => setEditDeadline(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      xl={3}
                      lg={4}
                      sm={6}
                    />

                    {record?.po_id && (
                      <>
                        <DetailsFormField
                          label="Item Required Delivery Date"
                          required
                          type="date"
                          value={editItemRequiredDeliveryDate}
                          onChange={(e) => setEditItemRequiredDeliveryDate(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          xl={3}
                          lg={4}
                          sm={6}
                        />

                        <DetailsFormField
                          label="Terms & Conditions Template"
                          required
                          xl={3}
                          lg={4}
                          sm={6}
                        >
                          <UniversalSearchableDropdown
                            options={termsOptions}
                            value={editTermsAndConditionsId}
                            onChange={(e) => setEditTermsAndConditionsId(e.target.value)}
                            placeholder="Select Template..."
                            showIcon={false}
                          />
                        </DetailsFormField>
                      </>
                    )}

                    <DetailsFormField
                      label="Delivery Location"
                      required
                      type="text"
                      value={editDeliveryLocation}
                      onChange={(e) => setEditDeliveryLocation(e.target.value)}
                      xl={3}
                      lg={4}
                      sm={6}
                    />

                    <Col xs={12}>
                      <SearchableCheckboxList
                        items={supplierItems}
                        selectedIds={editSelectedSupplierIds}
                        onToggle={toggleSupplier}
                        onSelectAll={handleSelectAllSuppliers}
                        placeholder="Search suppliers by name, or by what they deliver…"
                        disabled={submitting}
                        label="Selected Suppliers"
                        required
                        emptyText="No suppliers available"
                        labelText={`Selected: ${editSelectedSupplierIds.length} supplier${editSelectedSupplierIds.length !== 1 ? 's' : ''}`}
                        showIdBadge={false}
                        gridMinWidth={matchedSuppliers ? '340px' : '260px'}
                      />
                    </Col>

                    <DetailsFormField
                      label="Notes"
                      xl={12}
                      lg={12}
                      sm={12}
                    >
                      <Form.Control
                        as="textarea"
                        rows={3}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Enter notes..."
                        disabled={submitting}
                      />
                    </DetailsFormField>
                  </Row>
                }
              >
                <DetailsField label="RFQ Number" value={record.rfq_no} fontMonospace />
                <DetailsField label="Source Type" value={record.po_id ? 'Purchase Order' : 'Requisition'} />
                <DetailsField label="Source Document">
                  <DetailCodeLink href={sourceDocumentHref} title="Click to view Raised Requisition Details">
                    {sourceDocumentCode || '—'}
                  </DetailCodeLink>
                </DetailsField>
                <DetailsField label="Requisition No">
                  <DetailCodeLink href={requisitionHref} title="Click to view Requisition Details">
                    {record.requisition_no || '—'}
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
                        <Badge
                          as="button"
                          type="button"
                          key={s.supplier_quotation_pk || s.id}
                          bg="primary-subtle"
                          className="selected-supplier-badge text-primary border border-none fs-14 py-1 px-1 d-inline-flex align-items-center gap-2 rounded-pill"
                          onClick={() => router.push(
                            `/procurement-management/supplier-quotation/${s.supplier_quotation_pk}?company_id=${activeCompanyId}`,
                          )}
                          title={`View ${s.supplier_name} quotation details`}
                        >
                          <span
                            className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white flex-shrink-0"
                            style={{
                              width: 28,
                              height: 28,
                            }}
                          >
                            <IconifyIcon icon="solar:user-broken" className="fs-18" />
                          </span>
                          <span>{s.supplier_name}</span>
                          {s.supplier_code && <span className="text-muted fs-13 font-monospace">({s.supplier_code})</span>}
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
                      />
                        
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

        <style jsx global>{`
          .selected-supplier-badge {
            background-color: rgba(var(--bs-primary-rgb), 0.1) !important;
            transition:
              background-color 0.15s ease,
              text-decoration-color 0.15s ease;
          }

          .selected-supplier-badge:hover {
            background-color: rgba(var(--bs-primary-rgb), 0.2) !important;
            text-decoration: underline;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default RfqDetailsPage
