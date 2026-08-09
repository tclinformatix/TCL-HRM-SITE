'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Form, Badge, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import AppButton from '@/components/ui/AppButton'

import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import SubmitReverseButtons from '@/components/legacy/SubmitReverseButtons'

import { stockTransferApi } from '../utils/stockTransferApi'
import LineItemsTable from '../components/LineItemsTable'

const StockTransferDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const transferId = params?.id

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('stock-transfer', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [warehouses, setWarehouses] = useState([])

  const [formData, setFormData] = useState({
    transfer_date: '',
    reason: '',
    remarks: '',
    source_warehouse_id: '',
    destination_warehouse_id: '',
  })

  // Loading and form states

  // Load details payload
  const loadDetails = useCallback(async () => {
    if (!transferId) return
    setPageLoading(true)
    try {
      const response = await stockTransferApi.getDetails(transferId)
      const data = response?.data || response
      setDetails(data)

      // Sync form state
      setFormData({
        transfer_date: data.transfer_date || '',
        reason: data.reason || '',
        remarks: data.remarks || '',
        source_warehouse_id: data.source_warehouse || '',
        destination_warehouse_id: data.destination_warehouse || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await stockTransferApi.getUtils(companyId)
        setWarehouses(utils?.warehouses || [])
      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [transferId, searchParams])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/stock-transfer?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        transfer_date: details.transfer_date || '',
        reason: details.reason || '',
        remarks: details.remarks || '',
        source_warehouse_id: details.source_warehouse || '',
        destination_warehouse_id: details.destination_warehouse || '',
      })
    }
    setIsEditing(false)
  }

  // Header update submission
  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.source_warehouse_id || !formData.destination_warehouse_id) {
      showToast('Source and Destination warehouses are required.', 'warning')
      return
    }
    if (String(formData.source_warehouse_id) === String(formData.destination_warehouse_id)) {
      showToast('Source and Destination Warehouses must differ.', 'warning')
      return
    }
    if (!formData.transfer_date) {
      showToast('Transfer date is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        transfer_date: formData.transfer_date,
        reason: formData.reason || undefined,
        remarks: formData.remarks || undefined,
        source_warehouse_id: formData.source_warehouse_id,
        destination_warehouse_id: formData.destination_warehouse_id,
      }
      await stockTransferApi.updateHeader(transferId, payload)
      showToast('Stock Transfer header updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update Stock Transfer header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Header delete workflows
  const handleDeleteSuccess = useCallback(() => {
    showToast('Stock Transfer deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/stock-transfer?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'

  const isSameWarehouse = formData.source_warehouse_id && formData.destination_warehouse_id && String(formData.source_warehouse_id) === String(formData.destination_warehouse_id)

  return (
    <PageAccessGuard featureName="stock-transfer" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Stock Transfer Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      >
        <PageTitle title={isEditing ? 'Edit Stock Transfer' : 'Stock Transfer Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={stockTransferApi}
        modelName="Stock Transfer"
        subTitle={details?.source_warehouse_name ? `From: ${details.source_warehouse_name} → To: ${details.destination_warehouse_name}` : ''}
        exportPdfInNewTab
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.source_warehouse_id || !formData.destination_warehouse_id || isSameWarehouse || !formData.transfer_date}
        canDelete={can.delete && isDraft}
        onDeleteSuccess={handleDeleteSuccess}
        onWorkflowSuccess={loadDetails}
      />

      <Row className="gy-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            {/* Metadata Card */}
            <DetailsCard
              title="Overview Specification"
              isEditing={isEditing}
              editContent={
                <Form onSubmit={handleSubmitEdit}>
                  <Row className="g-3">
                    <DetailsFormField label="Source Warehouse" required xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={warehouseOptions}
                        value={formData.source_warehouse_id}
                        onChange={(e) => handleFormChange('source_warehouse_id', e.target.value)}
                        placeholder="Select Source Warehouse"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Destination Warehouse" required xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={warehouseOptions}
                        value={formData.destination_warehouse_id}
                        onChange={(e) => handleFormChange('destination_warehouse_id', e.target.value)}
                        placeholder="Select Destination Warehouse"
                        showIcon={false}
                      />
                      {isSameWarehouse && (
                        <div className="text-danger fs-11 mt-1">
                          Destination warehouse must differ from source warehouse.
                        </div>
                      )}
                    </DetailsFormField>

                    <DetailsFormField
                      label="Transfer Date"
                      required
                      xl={4}
                      lg={6}
                      sm={12}
                      type="date"
                      value={formData.transfer_date}
                      onChange={(e) => handleFormChange('transfer_date', e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                    />

                    <DetailsFormField
                      label="Reason"
                      xl={6}
                      lg={6}
                      sm={12}
                      type="text"
                      value={formData.reason}
                      onChange={(e) => handleFormChange('reason', e.target.value)}
                      placeholder="Reason for transfer"
                    />

                    <DetailsFormField
                      label="Remarks"
                      xl={6}
                      lg={6}
                      sm={12}
                      as="textarea"
                      rows={2}
                      value={formData.remarks}
                      onChange={(e) => handleFormChange('remarks', e.target.value)}
                      placeholder="Additional notes"
                    />
                  </Row>
                </Form>
              }
            >
              <DetailsField label="Transfer Number" value={details?.transfer_no} fontMonospace />
              <DetailsField label="Status">
                <Badge
                  bg={
                    details?.status === 'APPROVED' ? 'success' :
                      details?.status === 'PENDING_APPROVAL' ? 'warning' :
                        details?.status === 'REJECTED' ? 'danger' :
                          details?.status === 'REVERSED' ? 'dark text-light' : 'secondary'
                  }
                  className="fw-semibold"
                >
                  {statusLabel}
                </Badge>
              </DetailsField>
              <DetailsField label="Source Warehouse">
                <a
                  href={`/inventory-management/warehouse-management/${details?.source_warehouse}?company=${details?.company || searchParams.get('company') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Source Warehouse Details"
                >
                  {details?.source_warehouse_name || '—'}
                  <span className="font-monospace text-primary">{details?.source_warehouse_code || '—'}</span>
                </a>
              </DetailsField>
              <DetailsField label="Destination Warehouse">
                <a
                  href={`/inventory-management/warehouse-management/${details?.destination_warehouse}?company=${details?.company || searchParams.get('company') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Destination Warehouse Details"
                >
                  {details?.destination_warehouse_name || '—'}
                  <span className="font-monospace text-primary">{details?.destination_warehouse_code || '—'}</span>
                </a>
              </DetailsField>
              <DetailsField label="Transfer Date" value={details?.transfer_date ? new Date(details.transfer_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              {/* Demand governance: the requisition this transfer fulfils (project stores). */}
              <DetailsField label="Requisition">
                {details?.requisition ? (
                  <Link
                    href={`/requisition-management/requisition-details/${details.requisition}?company=${details.company || searchParams.get('company') || ''}`}
                    className="text-primary fw-semibold font-monospace fs-13"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {details.requisition_no || details.requisition}
                  </Link>
                ) : '—'}
              </DetailsField>
              <DetailsField label="Transferred By" value={
                details?.transferred_by !== null && details?.transferred_by !== undefined ?
                `${details?.transferred_by.transferred_by_name} (${details?.transferred_by.transferred_by_employee_id})`
                : '—'
              } />
              <DetailsField label="Transfer Value (Base)" value={details?.transfer_value_base} fontMonospace />
              {details?.journal_entry && (
                <DetailsField label="Accounting Voucher" fontMonospace>
                  <span className="d-inline-flex align-items-center gap-2">
                    <Link
                      href={`/accounting/voucher-details/${details.journal_entry}?company=${details.company || searchParams.get('company') || ''}`}
                      className="text-primary fw-semibold font-monospace fs-13"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {details.journal_doc_no || 'View voucher'}
                    </Link>
                    {details?.journal_entry_status && (
                      <Badge bg={details.journal_entry_status === 'POSTED' ? 'success' : 'secondary'} className="fs-11">
                        {details.journal_entry_status}
                      </Badge>
                    )}
                  </span>
                </DetailsField>
              )}
              {details?.approved_by && <DetailsField label="Approved By" value={details.approved_by} />}
              {details?.approved_at && <DetailsField label="Approved At" value={new Date(details.approved_at).toLocaleDateString('en-GB')} fontMonospace />}
              {details?.rejected_by && <DetailsField label="Rejected By" value={details.rejected_by} />}
              {details?.rejected_at && <DetailsField label="Rejected At" value={new Date(details.rejected_at).toLocaleDateString('en-GB')} fontMonospace />}
              {details?.rejection_reason && <DetailsField label="Rejection Reason" value={details.rejection_reason} />}
              {details?.is_reversed && (
                <>
                  <DetailsField label="Reversed" value="Yes" />
                  {details?.reversal_of && <DetailsField label="Reversal Of" value={details.reversal_of} fontMonospace />}
                </>
              )}
              <DetailsField label="Reason" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.reason || '—'}</span>
              </DetailsField>
              <DetailsField label="Remarks" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
              </DetailsField>

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details ?? {}}
                    signatory_history={details?.signatory_history ?? {}}
                    objectId={details?.id}
                    modelName="stocktransfer"
                    status={details?.status}
                    uiPermissions={{
                      ...can,
                      canApprove: true,
                      canReject: true,
                      canSubmit: true,
                    }}
                    onActionSuccess={loadDetails}
                  />
                </div>
              </Col>
            </DetailsCard>

            {/* Line Items Card */}
            <LineItemsTable
              data={details?.line_items || []}
              isDraft={isDraft}
              canUpdate={can.update}
              companyId={details?.company}
              sourceWarehouseId={details?.source_warehouse}
              destinationWarehouseId={details?.destination_warehouse}
              requisitionId={details?.requisition}
              transferId={details?.id}
              canAuditView={can.auditView}
              canAuditViewModel={can.auditViewModel}
            />
          </div>
        </Col>
      </Row>

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default StockTransferDetailsPage
