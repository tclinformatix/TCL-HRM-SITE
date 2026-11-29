'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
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

import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import { reasonVariant } from '../hooks/useStockAdjustmentTableConfig'
import LineItemsTable from '../components/LineItemsTable'
import VoucherLink from '@/components/ui/VoucherLink'

const StockAdjustmentDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const adjustmentId = params?.id

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('stock-adjustment', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [optionsCompany, setOptionsCompany] = useState('')
  const [reasonChoices, setReasonChoices] = useState({})

  const [formData, setFormData] = useState({
    adjustment_date: '',
    reason_code: '',
    reason: '',
    remarks: '',
    warehouse_id: '',
    cost_center_id: '',
  })

  // Loading and form states

  // Load details payload
  const loadDetails = useCallback(async (isRefresh = false) => {
    if (!adjustmentId) return
    if (!isRefresh) {
      setPageLoading(true)
    }
    try {
      const response = await stockAdjustmentApi.getDetails(adjustmentId)
      const data = response?.data || response
      setDetails(data)

      // Sync form state
      setFormData({
        adjustment_date: data.adjustment_date || '',
        reason_code: data.reason_code || '',
        reason: data.reason || '',
        remarks: data.remarks || '',
        warehouse_id: data.warehouse || '',
        cost_center_id: data.cost_center || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await stockAdjustmentApi.getUtils({ static: 'true' })
        setOptionsCompany(companyId)
        setReasonChoices(utils?.stock_adjustment_reason || {})
      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load details.', 'danger')
      }
    } finally {
      if (!isRefresh) {
        setPageLoading(false)
      }
    }
  }, [adjustmentId, searchParams])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/stock-adjustment?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        adjustment_date: details.adjustment_date || '',
        reason_code: details.reason_code || '',
        reason: details.reason || '',
        remarks: details.remarks || '',
        warehouse_id: details.warehouse || '',
        cost_center_id: details.cost_center || '',
      })
    }
    setIsEditing(false)
  }

  // Header update submission
  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.warehouse_id) {
      showToast('Warehouse is required.', 'warning')
      return
    }
    if (!formData.reason_code) {
      showToast('Reason category is required.', 'warning')
      return
    }
    if (!formData.reason) {
      showToast('Reason details are required.', 'warning')
      return
    }
    if (!formData.adjustment_date) {
      showToast('Adjustment date is required.', 'warning')
      return
    }
    const todayStr = new Date().toISOString().split('T')[0]
    if (formData.adjustment_date > todayStr) {
      showToast('Adjustment date cannot be in the future.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        adjustment_date: formData.adjustment_date,
        reason_code: formData.reason_code,
        reason: formData.reason,
        remarks: formData.remarks || undefined,
        warehouse_id: formData.warehouse_id,
        cost_center_id: formData.cost_center_id || undefined,
      }
      await stockAdjustmentApi.updateHeader(adjustmentId, payload)
      showToast('Stock Adjustment header updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update Stock Adjustment header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Header delete workflows
  const handleDeleteSuccess = useCallback(() => {
    showToast('Stock Adjustment deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/stock-adjustment?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  // Paginated, server-searchable pickers (stock-adjustment/utils keys)
  const warehouseField = useUtilsOptions(stockAdjustmentApi.getUtils, 'warehouses', {
    params: { company_id: optionsCompany }, enabled: !!optionsCompany,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const costCenterField = useUtilsOptions(stockAdjustmentApi.getUtils, 'cost_centers', {
    params: { company_id: optionsCompany }, enabled: !!optionsCompany,
    labelKey: 'cost_center_name', searchParam: 'cost_center_search',
  })
  const warehouseOptions = warehouseField.options
  const costCenterOptions = costCenterField.options
  const reasonOptions = useMemo(
    () => Object.entries(reasonChoices).map(([value, label]) => ({ value, label })),
    [reasonChoices]
  )

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'

  return (
    <PageAccessGuard featureName="stock-adjustment" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Stock Adjustment Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      >
        <PageTitle title={isEditing ? 'Edit Stock Adjustment' : 'Stock Adjustment Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={stockAdjustmentApi}
        modelName="Stock Adjustment"
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        exportPdfInNewTab
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.warehouse_id || !formData.reason_code || !formData.reason || !formData.adjustment_date}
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
                    <DetailsFormField label="Warehouse" required xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        {...warehouseField.dropdownProps}
                        options={warehouseOptions}
                        initialLabel={(details?.warehouse_code ? `${details.warehouse_code} - ${details.warehouse_name}` : details?.warehouse_name) || null}
                        value={formData.warehouse_id}
                        onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                        placeholder="Select Warehouse"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Cost Center" xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        {...costCenterField.dropdownProps}
                        options={costCenterOptions}
                        initialLabel={(details?.cost_center_name) || null}
                        value={formData.cost_center_id}
                        onChange={(e) => handleFormChange('cost_center_id', e.target.value)}
                        placeholder="Select Cost Center"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Adjustment Date"
                      required
                      xl={4}
                      lg={6}
                      sm={12}
                      type="date"
                      value={formData.adjustment_date}
                      onChange={(e) => handleFormChange('adjustment_date', e.target.value)}
                      max={new Date().toISOString().split('T')[0]}
                    />

                    <DetailsFormField label="Reason Category" required xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={reasonOptions}
                        value={formData.reason_code}
                        onChange={(e) => handleFormChange('reason_code', e.target.value)}
                        placeholder="Select Reason Category"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Reason Details"
                      required
                      xl={6}
                      lg={6}
                      sm={12}
                      type="text"
                      value={formData.reason}
                      onChange={(e) => handleFormChange('reason', e.target.value)}
                      placeholder="What happened? e.g. pilferage detected during night shift"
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
              <DetailsField label="Adjustment Number" value={details?.adjustment_no} fontMonospace />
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
              <DetailsField label="Warehouse">
                <a
                  href={`/inventory-management/warehouse-management/${details?.warehouse}?company=${details?.company || searchParams.get('company') || ''}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark"
                  style={{ whiteSpace: 'normal' }}
                  title="Click to view Warehouse Details"
                >
                  {details?.warehouse_name || '—'}
                  <span className="font-monospace text-primary">{details?.warehouse_code || '—'}</span>
                </a>
              </DetailsField>
              <DetailsField label="Reason Category">
                <Badge bg={reasonVariant(details?.reason_code)} className="fw-semibold">
                  {details?.reason_code_display || details?.reason_code || '—'}
                </Badge>
              </DetailsField>
              <DetailsField label="Cost Center" value={details?.cost_center_name || '—'} />
              <DetailsField label="Adjustment Date" value={details?.adjustment_date ? new Date(details.adjustment_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              <DetailsField label="Adjusted By" value={details?.adjusted_by} />
              <DetailsField label="Net Value (Base)" value={details?.adjustment_value_base} fontMonospace />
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
              {details?.journal_entry && (
                <DetailsField label="Accounting Voucher">
                  <VoucherLink
                    entryId={details.journal_entry}
                    docNo={details.journal_doc_no || details.journal_entry_no}
                    status={details.journal_entry_status}
                    company={details.company}
                  />
                </DetailsField>
              )}
              {/* Where the gain/loss leg will land — visible before approval, not only
                  after the voucher is posted. */}
              {details?.resolved_accounts?.length > 0 && (
                <DetailsField label="Gain / Loss Account" xl={6} lg={6} sm={12}>
                  <div className="d-flex flex-column gap-1">
                    {details.resolved_accounts.map((row) => (
                      <div key={row.item_category} className="fs-13">
                        <span className="text-muted">{row.item_category}: </span>
                        {row.account_code ? (
                          <>
                            <span className="font-monospace text-dark fw-semibold">
                              {row.account_code} — {row.account_name}
                            </span>
                            <span className="text-muted fs-11 ms-1">
                              {row.source === 'reason_mapping'
                                ? '(from reason mapping)'
                                : '(item category default)'}
                            </span>
                          </>
                        ) : (
                          <span className="text-danger fw-semibold">
                            Not configured — approval will fail
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </DetailsField>
              )}
              <DetailsField label="Reason Details" xl={6} lg={6} sm={12}>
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
                    modelName="stockadjustment"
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
              warehouseId={details?.warehouse}
              adjustmentId={details?.id}
              onRefresh={() => loadDetails(true)}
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

export default StockAdjustmentDetailsPage
