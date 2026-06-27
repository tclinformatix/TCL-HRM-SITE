'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Form, Badge, Spinner } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import ModuleStateGuard from '@/components/ModuleStateGuard'
import AppButton from '@/components/AppButton'

import SignatoryCard from '@/components/signatory/SignatoryCard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'

import { openingStockApi } from '../utils/opening-stockApi'
import LineItemsTable from '../components/LineItemsTable'
import { formatNumber } from '@/utils/numberFormatter'

const OpeningStockDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const openingStockId = params?.id

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('opening-stock', [
    'view', 'create', 'update', 'delete', 'audit-view', 'submit', 'reverse'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [costCenters, setCostCenters] = useState([])
  const [accounts, setAccounts] = useState([])
  const [warehouses, setWarehouses] = useState([])

  const [formData, setFormData] = useState({
    opening_date: '',
    remarks: '',
    cost_center_id: '',
    warehouse_id: '',
    equity_account_id: '',
  })

  // Confirmation modal states
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [showReverseConfirm, setShowReverseConfirm] = useState(false)

  // Load details payload
  const loadDetails = useCallback(async () => {
    if (!openingStockId) return
    setPageLoading(true)
    try {
      const response = await openingStockApi.getDetails(openingStockId)
      const data = response?.data || response
      setDetails(data)

      // Sync form state
      setFormData({
        opening_date: data.opening_date || '',
        remarks: data.remarks || '',
        cost_center_id: data.cost_center || '',
        warehouse_id: data.warehouse || '',
        equity_account_id: data.equity_account || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        // Fetch static utilities (cost centers, accounts)
        const utils = await openingStockApi.getUtils(companyId)
        setCostCenters(utils?.cost_centers || [])
        setAccounts(utils?.accounts || [])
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
  }, [openingStockId, searchParams])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // Fetch warehouses dynamically when cost_center_id changes
  useEffect(() => {
    const companyId = details?.company || searchParams.get('company')
    if (!companyId || !formData.cost_center_id) {
      setWarehouses([])
      return
    }
    ;(async () => {
      try {
        const utils = await openingStockApi.getUtils(companyId, '', formData.cost_center_id)
        setWarehouses(utils?.warehouses || [])
      } catch (err) {
        console.error('Failed to load warehouses', err)
      }
    })()
  }, [details?.company, searchParams, formData.cost_center_id])

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/opening-stock?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        opening_date: details.opening_date || '',
        remarks: details.remarks || '',
        cost_center_id: details.cost_center || '',
        warehouse_id: details.warehouse || '',
        equity_account_id: details.equity_account || '',
      })
    }
    setIsEditing(false)
  }

  // Header update submission
  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.cost_center_id || !formData.warehouse_id || !formData.equity_account_id) {
      showToast('Cost Center, Warehouse, and Equity Account are required.', 'warning')
      return
    }
    if (!formData.opening_date) {
      showToast('Opening date is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        opening_date: formData.opening_date,
        remarks: formData.remarks || undefined,
        cost_center_id: formData.cost_center_id,
        warehouse_id: formData.warehouse_id,
        equity_account_id: formData.equity_account_id,
      }
      await openingStockApi.updateHeader(openingStockId, payload)
      showToast('Opening Stock header updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update Opening Stock header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Submit approval workflow
  const handleSubmitApproval = () => {
    if (!details?.line_items || details.line_items.length === 0) {
      showToast('Cannot submit: Opening Stock must contain at least 1 line item.', 'warning')
      return
    }
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
    setSubmitting(true)
    try {
      await openingStockApi.submitApproval(openingStockId)
      showToast('Opening Stock submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit Opening Stock.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Reverse workflow
  const handleReverse = () => {
    setShowReverseConfirm(true)
  }

  const handleConfirmReverse = async () => {
    setShowReverseConfirm(false)
    setSubmitting(true)
    try {
      await openingStockApi.reverse(openingStockId)
      showToast('Opening Stock reversed successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to reverse Opening Stock.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Header delete workflow
  const handleDeleteSuccess = () => {
    showToast('Opening Stock deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/opening-stock?company=${defaultCompany}`)
  }

  // Form option lists
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const accountOptions = useOpt(accounts, 'id', (acc) => acc.code ? `${acc.code} - ${acc.name}` : acc.name)

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'
  const showSignatories = details?.signatory_details && Object.keys(details.signatory_details).length > 0

  const formatVal = (v) => {
    return formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }

  return (
    <PageAccessGuard featureName="opening-stock" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Opening Stock Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      >
        <PageTitle title={isEditing ? 'Edit Opening Stock' : 'Opening Stock Details'} />

        <DetailsPageHeader
          title={details?.opening_no || 'Opening Stock Details'}
          subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          canUpdate={can.update && isDraft}
          editLabel="Edit Header"
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          saveDisabled={!formData.cost_center_id || !formData.warehouse_id || !formData.equity_account_id || !formData.opening_date}
          canDelete={can.delete && isDraft}
          canHistory={can.auditView}
          onDelete={() => openingStockApi.deleteStock(openingStockId)}
          onDeleteSuccess={handleDeleteSuccess}
          historyFetchData={() => openingStockApi.getHistory(openingStockId)}
          historyModelName={`Opening Stock: ${details?.opening_no || ''}`}
          deleteTitle="Delete Opening Stock"
          deleteMessage="Are you sure you want to permanently delete this opening stock record?"
          deleteItemName={details?.opening_no}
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
              {/* Overview Specification Card */}
              <DetailsCard
                title="Overview Specification"
                isEditing={isEditing}
                editContent={
                  <Form onSubmit={handleSubmitEdit}>
                    <Row className="g-3">
                      <Col xl={6} lg={6} sm={12}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">
                            Opening Date <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="date"
                            value={formData.opening_date}
                            onChange={(e) => handleFormChange('opening_date', e.target.value)}
                            max={new Date().toISOString().split('T')[0]}
                            required
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </Form>
                }
              >
                <DetailsField label="Opening Number" value={details?.opening_no} fontMonospace />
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
                <DetailsField label="Opening Date" value={details?.opening_date ? new Date(details.opening_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
                <DetailsField label="Opening Value (Base)" value={details?.opening_value_base ? formatVal(details.opening_value_base) : '—'} fontMonospace />
                <DetailsField label="Reversed" value={details?.is_reversed ? 'Yes' : 'No'} />
                {details?.reversal_of && <DetailsField label="Reversal Of" value={details.reversal_of} fontMonospace />}
              </DetailsCard>

              {/* Reference Specification Card */}
              <DetailsCard
                title="Reference Specification"
                isEditing={isEditing}
                editContent={
                  <Form onSubmit={handleSubmitEdit}>
                    <Row className="g-3">
                      <Col xl={4} lg={6} sm={12}>
                        <UniversalSearchableDropdown
                          label="Cost Center"
                          required
                          options={costCenterOptions}
                          value={formData.cost_center_id}
                          onChange={(e) => handleFormChange('cost_center_id', e.target.value)}
                          placeholder="Select Cost Center"
                          showIcon={false}
                        />
                      </Col>
                      <Col xl={4} lg={6} sm={12}>
                        <UniversalSearchableDropdown
                          label="Warehouse"
                          required
                          options={warehouseOptions}
                          value={formData.warehouse_id}
                          onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                          placeholder="Select Warehouse"
                          showIcon={false}
                          disabled={!formData.cost_center_id}
                        />
                      </Col>
                      <Col xl={4} lg={6} sm={12}>
                        <UniversalSearchableDropdown
                          label="Equity Account"
                          required
                          options={accountOptions}
                          value={formData.equity_account_id}
                          onChange={(e) => handleFormChange('equity_account_id', e.target.value)}
                          placeholder="Select Equity Account"
                          showIcon={false}
                        />
                      </Col>
                    </Row>
                  </Form>
                }
              >
                <DetailsField label="Company" value={details?.company_name} />
                <DetailsField label="Cost Center" value={details?.cost_center_name} />
                <DetailsField label="Warehouse" value={details?.warehouse_name} />
                <DetailsField label="Equity Account" value={details?.equity_account_name || details?.equity_account} />
              </DetailsCard>

              {/* Audit Card */}
              <DetailsCard
                title="Audit Specification"
                isEditing={isEditing}
                editContent={
                  <Form onSubmit={handleSubmitEdit}>
                    <Row className="g-3">
                      <Col xl={12} sm={12}>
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
                <DetailsField label="Created By" value={details?.created_by} />
                <DetailsField label="Created At" value={details?.created_at ? new Date(details.created_at).toLocaleString('en-GB') : '—'} fontMonospace />
                <DetailsField label="Last Updated By" value={details?.last_updated_by} />
                <DetailsField label="Last Updated At" value={details?.last_updated_at ? new Date(details.last_updated_at).toLocaleString('en-GB') : '—'} fontMonospace />
                {details?.approved_by && <DetailsField label="Approved By" value={details.approved_by} />}
                {details?.approved_at && <DetailsField label="Approved At" value={new Date(details.approved_at).toLocaleString('en-GB')} fontMonospace />}
                <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                  <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
                </DetailsField>
              </DetailsCard>

              {/* Line Items Card */}
              <LineItemsTable
                isDraft={isDraft}
                canUpdate={can.update}
                companyId={details?.company}
                costCenterId={details?.cost_center}
                warehouseId={details?.warehouse}
                openingStockId={details?.id}
              />
            </div>
          </Col>

          {/* Signatory Card Row */}
          {showSignatories && (
            <Col xs={12}>
              <SignatoryCard
                signatory_details={details.signatory_details ?? {}}
                signatory_history={details.signatory_history ?? {}}
                objectId={details.id}
                modelName="openingstock"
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
          message="Are you sure you want to submit this Opening Stock for approval?"
          submitting={submitting}
        />

        {/* Reverse Confirmation Modal */}
        <ActionConfirmModal
          show={showReverseConfirm}
          onHide={() => setShowReverseConfirm(false)}
          onConfirm={handleConfirmReverse}
          actionName="Reverse"
          variant="danger"
          message="Are you sure you want to reverse this Opening Stock record?"
          submitting={submitting}
        />

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default OpeningStockDetailsPage
