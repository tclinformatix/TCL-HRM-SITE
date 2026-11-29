'use client'

import useUtilsOptions from '@/hooks/useUtilsOptions'
import { useCallback, useEffect, useState } from 'react'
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
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [optionsCompany, setOptionsCompany] = useState('')

  const [formData, setFormData] = useState({
    opening_date: '',
    remarks: '',
    cost_center_id: '',
    project: '',
    warehouse_id: '',
    equity_account_id: '',
  })

  // Loading and form states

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
        project: data.warehouse_project || '',
        warehouse_id: data.warehouse || '',
        equity_account_id: data.equity_account || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        // The pickers below page through opening-stock/utils for this company.
        setOptionsCompany(companyId)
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
        project: details.warehouse_project || '',
        warehouse_id: details.warehouse || '',
        equity_account_id: details.equity_account || '',
      })
    }
    setIsEditing(false)
  }

  // Header update submission
  const handleSubmitEdit = async (e) => {
    e.preventDefault()
    if (!formData.project || !formData.cost_center_id || !formData.warehouse_id || !formData.equity_account_id) {
      showToast('Project, Cost Center, Warehouse, and Equity Account are required.', 'warning')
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

  // Header delete workflow
  const handleDeleteSuccess = () => {
    showToast('Opening Stock deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/opening-stock?company=${defaultCompany}`)
  }

  // Form option lists
  // Paginated, server-searchable pickers (opening-stock/utils keys)
  const costCenterField = useUtilsOptions(openingStockApi.getUtils, 'cost_centers', {
    params: { company_id: optionsCompany },
enabled: !!optionsCompany,
    labelKey: 'cost_center_name',
searchParam: 'cost_center_search',
  })
  const projectField = useUtilsOptions(openingStockApi.getUtils, 'projects', {
    params: { company_id: optionsCompany },
enabled: !!optionsCompany,
    valueKey: 'project_code',
labelKey: 'project_name',
searchParam: 'project_search',
  })
  const accountField = useUtilsOptions(openingStockApi.getUtils, 'accounts', {
    params: { company_id: optionsCompany },
enabled: !!optionsCompany,
    labelKey: (acc) => (acc.code ? `${acc.code} - ${acc.name}` : acc.name),
searchParam: 'account_search',
  })
  const warehouseField = useUtilsOptions(openingStockApi.getUtils, 'warehouses', {
    params: { company_id: optionsCompany, project_code: formData.project },
    enabled: !!optionsCompany && !!formData.project,
    labelKey: (w) => (w.code ? `${w.code} - ${w.name}` : w.name),
  })
  const costCenterOptions = costCenterField.options
  const projectOptions = projectField.options
  const warehouseOptions = warehouseField.options
  const accountOptions = accountField.options

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'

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
          record={details}
          can={can}
          api={openingStockApi}
          modelName="Opening Stock"
          subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
          onBack={handleBack}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          canUpdate={can.update && isDraft}
          submitting={submitting}
          onSubmitEdit={handleSubmitEdit}
          onCancelEdit={handleCancelEdit}
          saveDisabled={!formData.project || !formData.cost_center_id || !formData.warehouse_id || !formData.equity_account_id || !formData.opening_date}
          canDelete={can.delete && isDraft}
          onDeleteSuccess={handleDeleteSuccess}
          onWorkflowSuccess={loadDetails}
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
                      <DetailsFormField
                        label="Opening Date"
                        required
                        type="date"
                        value={formData.opening_date}
                        onChange={(e) => handleFormChange('opening_date', e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                      />

                      <DetailsFormField label="Project" required >
                        <UniversalSearchableDropdown
                          {...projectField.dropdownProps}
                          options={projectOptions}
                          initialLabel={(details?.warehouse_project_name) || null}
                          value={formData.project}
                          onChange={(e) => handleFormChange('project', e.target.value)}
                          placeholder="Select Project"
                          showIcon={false}
                        />
                      </DetailsFormField>

                      <DetailsFormField label="Warehouse" required >
                        <UniversalSearchableDropdown
                          {...warehouseField.dropdownProps}
                          options={warehouseOptions}
                          initialLabel={(details?.warehouse_code ? `${details.warehouse_code} - ${details.warehouse_name}` : details?.warehouse_name) || null}
                          value={formData.warehouse_id}
                          onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                          placeholder={formData.project ? 'Select Warehouse' : 'Select Project First'}
                          showIcon={false}
                          disabled={!formData.project}
                        />
                      </DetailsFormField>

                      <DetailsFormField label="Cost Center" required >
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

                      <DetailsFormField label="Equity Account" required >
                        <UniversalSearchableDropdown
                          {...accountField.dropdownProps}
                          options={accountOptions}
                          value={formData.equity_account_id}
                          onChange={(e) => handleFormChange('equity_account_id', e.target.value)}
                          placeholder="Select Equity Account"
                          showIcon={false}
                        />
                      </DetailsFormField>

                      <DetailsFormField
                        label="Remarks"
                        xl={12}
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
                <DetailsField label="Project" value={details?.warehouse_project_name || '—'} />
                <DetailsField label="Cost Center" value={details?.cost_center_name} />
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
                <DetailsField label="Equity Account" value={details?.equity_account_name || details?.equity_account} />

                <DetailsField label="Reversed" value={details?.is_reversed ? 'Yes' : 'No'} />
                {details?.reversal_of && <DetailsField label="Reversal Of" value={details.reversal_of} fontMonospace />}

                <DetailsField label="Created By" value={details?.created_by} />
                <DetailsField label="Created At" value={details?.created_at ? new Date(details.created_at).toLocaleString('en-GB') : '—'} fontMonospace />
                <DetailsField label="Last Updated By" value={details?.last_updated_by} />
                <DetailsField label="Last Updated At" value={details?.last_updated_at ? new Date(details.last_updated_at).toLocaleString('en-GB') : '—'} fontMonospace />
                {details?.approved_by && <DetailsField label="Approved By" value={details.approved_by} />}
                {details?.approved_at && <DetailsField label="Approved At" value={new Date(details.approved_at).toLocaleString('en-GB')} fontMonospace />}

                <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                  <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
                </DetailsField>

                <Col xs={12}>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-end">
                    <SignatoryApprovalButton
                      signatory_details={details?.signatory_details ?? {}}
                      signatory_history={details?.signatory_history ?? {}}
                      objectId={details?.id}
                      modelName="openingstock"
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
                isDraft={isDraft}
                canUpdate={can.update}
                canAuditView={can.auditView}
                canAuditViewModel={can.auditViewModel}
                companyId={details?.company}
                costCenterId={details?.cost_center}
                warehouseId={details?.warehouse}
                openingStockId={details?.id}
              />
            </div>
          </Col>
        </Row>

      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default OpeningStockDetailsPage
