'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge, Spinner, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import AppButton from '@/components/AppButton'

import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import LineItemsTable from '../components/LineItemsTable'

const StockAdjustmentDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const adjustmentId = params?.id

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'stock-adjustment': ['view', 'create', 'update', 'delete', 'audit-view', 'submit', 'reverse'],
  })

  const can = useMemo(() => ({
    view: hasPermission('stock-adjustment', 'view'),
    update: hasPermission('stock-adjustment', 'update'),
    delete: hasPermission('stock-adjustment', 'delete'),
    auditView: hasPermission('stock-adjustment', 'audit-view'),
    submit: hasPermission('stock-adjustment', 'submit'),
    reverse: hasPermission('stock-adjustment', 'reverse'),
  }), [hasPermission])

  const [details, setDetails] = useState(null)
  const [lineItemsCount, setLineItemsCount] = useState(0)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [warehouses, setWarehouses] = useState([])
  const [costCenters, setCostCenters] = useState([])

  const [formData, setFormData] = useState({
    adjustment_date: '',
    reason: '',
    remarks: '',
    warehouse_id: '',
    cost_center_id: '',
  })

  // Header confirm actions states
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [showReverseConfirm, setShowReverseConfirm] = useState(false)
  const [reversalReason, setReversalReason] = useState('')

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
        reason: data.reason || '',
        remarks: data.remarks || '',
        warehouse_id: data.warehouse || '',
        cost_center_id: data.cost_center || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        const utils = await stockAdjustmentApi.getUtils(companyId)
        setWarehouses(utils?.warehouses || [])
        setCostCenters(utils?.cost_centers || [])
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
    if (!formData.reason) {
      showToast('Reason is required.', 'warning')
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

  // Submit approval workflow
  const handleSubmitApproval = () => {
    if (lineItemsCount === 0) {
      showToast('Cannot submit: Stock Adjustment must contain at least 1 line item.', 'warning')
      return
    }
    // Check if Cost Center is filled before submission if the backend requires it
    if (!details?.cost_center) {
      showToast('Cost Center must be specified before submitting for approval.', 'warning')
      return
    }
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
    setSubmitting(true)
    try {
      await stockAdjustmentApi.submitApproval(adjustmentId)
      showToast('Stock Adjustment submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit Stock Adjustment.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Reverse workflow
  const handleReverse = () => {
    setReversalReason('')
    setShowReverseConfirm(true)
  }

  const handleConfirmReverse = async () => {
    if (!reversalReason.trim()) {
      showToast('Please provide a reversal reason.', 'warning')
      return
    }
    setShowReverseConfirm(false)
    setSubmitting(true)
    try {
      await stockAdjustmentApi.reverse(adjustmentId, reversalReason.trim())
      showToast('Stock Adjustment reversed successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to reverse Stock Adjustment.', 'danger')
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

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'
  const showSignatories = details?.signatory_details && Object.keys(details.signatory_details).length > 0

  if (apiError) {
    if (apiError.status === 404) {
      return <NotFound />
    }
    if (apiError.status === 500) {
      return (
        <ErrorPage
          error={apiError}
          reset={() => {
            setApiError(null)
            window.location.reload()
          }}
        />
      )
    }
  }

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="Stock Adjustment Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="stock-adjustment" requiredAction="view">
      <PageTitle title={isEditing ? 'Edit Stock Adjustment' : 'Stock Adjustment Details'} />

      <DetailsPageHeader
        title={details?.adjustment_no || 'Stock Adjustment Details'}
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        editLabel="Edit Header"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.warehouse_id || !formData.reason || !formData.adjustment_date}
        canDelete={can.delete && isDraft}
        canHistory={can.auditView}
        onDelete={() => stockAdjustmentApi.deleteAdjustment(adjustmentId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => stockAdjustmentApi.getHistory(adjustmentId)}
        historyModelName={`Stock Adjustment: ${details?.adjustment_no || ''}`}
        deleteTitle="Delete Stock Adjustment"
        deleteMessage="Are you sure you want to permanently delete this stock adjustment?"
        deleteItemName={details?.adjustment_no}
        extraActions={
          <>
            {details?.can_submit && can.submit && (
              <AppButton
                variant="success"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1"
                onClick={handleSubmitApproval}
                disabled={submitting}
              >
                {submitting && <Spinner animation="border" size="sm" />}
                <span>Submit</span>
              </AppButton>
            )}
            {details?.can_reverse && can.reverse && (
              <AppButton
                variant="soft-danger"
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1"
                onClick={handleReverse}
                disabled={submitting}
              >
                {submitting && <Spinner animation="border" size="sm" />}
                <span>Reverse</span>
              </AppButton>
            )}
          </>
        }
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
                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Warehouse"
                        required
                        options={warehouseOptions}
                        value={formData.warehouse_id}
                        onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                        placeholder="Select Warehouse"
                        showIcon={false}
                      />
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Cost Center"
                        options={costCenterOptions}
                        value={formData.cost_center_id}
                        onChange={(e) => handleFormChange('cost_center_id', e.target.value)}
                        placeholder="Select Cost Center"
                        showIcon={false}
                      />
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Adjustment Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          value={formData.adjustment_date}
                          onChange={(e) => handleFormChange('adjustment_date', e.target.value)}
                          max={new Date().toISOString().split('T')[0]}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col xl={6} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Reason <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.reason}
                          onChange={(e) => handleFormChange('reason', e.target.value)}
                          placeholder="Reason for adjustment"
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col xl={6} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Remarks</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={formData.remarks}
                          onChange={(e) => handleFormChange('remarks', e.target.value)}
                          placeholder="Additional notes"
                        />
                      </Form.Group>
                    </Col>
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
              <DetailsField label="Warehouse" value={details?.warehouse_name} />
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
                <DetailsField label="Journal Entry">
                  <Link
                    href={`/accounting/voucher-management?company=${details.company}&journal_entry_id=${details.journal_entry}`}
                    className="fw-bold font-monospace text-primary text-decoration-underline"
                  >
                    {details.journal_entry_no || `JE-${details.journal_entry}`}
                  </Link>
                </DetailsField>
              )}
              <DetailsField label="Reason" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.reason || '—'}</span>
              </DetailsField>
              <DetailsField label="Remarks" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
              </DetailsField>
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
              onLinesCountChange={setLineItemsCount}
            />
          </div>
        </Col>

        {/* Signatory Card Flow */}
        {showSignatories && (
          <Col xs={12}>
            <SignatoryCard
              signatory_details={details.signatory_details ?? {}}
              signatory_history={details.signatory_history ?? {}}
              objectId={details.id}
              modelName="stockadjustment"
              status={details.status}
              uiPermissions={{
                ...can,
                canApprove: true,
                canReject: true,
                canSubmit: true,
              }}
              onActionSuccess={loadDetails}
            />
          </Col>
        )}
      </Row>

      {/* Submit Approval Confirmation Modal */}
      <ActionConfirmModal
        show={showSubmitConfirm}
        onHide={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmitApproval}
        actionName="Submit"
        variant="success"
        message="Are you sure you want to submit this Stock Adjustment for approval?"
        submitting={submitting}
      />

      {/* Reverse Confirmation Modal */}
      <Modal show={showReverseConfirm} onHide={() => !submitting && setShowReverseConfirm(false)} centered>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold text-danger">Reverse Stock Adjustment</Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-3">
          <Form.Group>
            <Form.Label className="fs-12 text-muted mb-1">
              Reversal Reason <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="Provide reason for reversing this stock adjustment"
              required
              disabled={submitting}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <AppButton
            variant="outline-secondary"
            size="sm"
            onClick={() => setShowReverseConfirm(false)}
            disabled={submitting}
          >
            Cancel
          </AppButton>
          <AppButton
            variant="danger"
            size="sm"
            onClick={handleConfirmReverse}
            disabled={submitting || !reversalReason.trim()}
          >
            {submitting ? 'Reversing...' : 'Reverse'}
          </AppButton>
        </Modal.Footer>
      </Modal>

    </PageAccessGuard>
  )
}

export default StockAdjustmentDetailsPage
