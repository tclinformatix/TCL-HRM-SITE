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

import { materialIssueApi } from '../utils/materialIssueApi'
import LineItemsTable from '../components/LineItemsTable'

const MaterialIssueDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const issueId = params?.id

  // Permission settings
  const { loading: permissionsLoading, can } = useModulePermissions('material-issue', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit', 'reverse'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Edit header states
  const [projects, setProjects] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [requisitions, setRequisitions] = useState([])
  const [costCenters, setCostCenters] = useState([])

  const [formData, setFormData] = useState({
    issue_date: '',
    purpose: '',
    remarks: '',
    project_code: '',
    cost_center_id: '',
    requisition_id: '',
    warehouse_id: '',
  })

  // Loading and form states

  // Load dynamic dropdowns from utils
  const loadDropdownOptions = useCallback(async (companyId, projectCode = '', requisitionId = '') => {
    if (!companyId) return
    try {
      const utils = await materialIssueApi.getUtils(companyId, projectCode, requisitionId)
      setWarehouses(utils?.warehouses || [])
      setCostCenters(utils?.cost_centers || [])
      if (!requisitionId) {
        setRequisitions(utils?.requisitions || [])
      }
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    }
  }, [])

  // Load details payload
  const loadDetails = useCallback(async () => {
    if (!issueId) return
    setPageLoading(true)
    try {
      const response = await materialIssueApi.getDetails(issueId)
      const data = response?.data || response
      setDetails(data)

      // Sync form state
      setFormData({
        issue_date: data.issue_date || '',
        purpose: data.purpose || '',
        remarks: data.remarks || '',
        project_code: data.project || '',
        cost_center_id: data.cost_center || '',
        requisition_id: data.requisition || '',
        warehouse_id: data.warehouse || '',
      })

      const companyId = data.company || searchParams.get('company')
      if (companyId) {
        // Load base projects first
        const baseUtils = await materialIssueApi.getUtils(companyId)
        setProjects(baseUtils?.projects || [])
        // Load other options filtered by project/requisition
        await loadDropdownOptions(companyId, data.project || '', data.requisition || '')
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
  }, [issueId, searchParams, loadDropdownOptions])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  // Watch project code in header form and update child filters
  const handleProjectChange = async (projCode) => {
    setFormData((prev) => ({ ...prev, project_code: projCode, requisition_id: '' }))
    const companyId = details?.company || searchParams.get('company')
    if (companyId) {
      await loadDropdownOptions(companyId, projCode, '')
    }
  }

  // Watch requisition ID in header form and update dropdown options
  const handleRequisitionChange = async (reqId) => {
    setFormData((prev) => ({ ...prev, requisition_id: reqId }))
    const companyId = details?.company || searchParams.get('company')
    if (companyId) {
      await loadDropdownOptions(companyId, formData.project_code || '', reqId)
    }
  }

  const handleBack = () => {
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/material-issue?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        issue_date: details.issue_date || '',
        purpose: details.purpose || '',
        remarks: details.remarks || '',
        project_code: details.project || '',
        cost_center_id: details.cost_center || '',
        requisition_id: details.requisition || '',
        warehouse_id: details.warehouse || '',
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
    if (!formData.issue_date) {
      showToast('Issue date is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        issue_date: formData.issue_date,
        purpose: formData.purpose || undefined,
        remarks: formData.remarks || undefined,
        project_code: formData.project_code || undefined,
        cost_center_id: formData.cost_center_id || undefined,
        requisition_id: formData.requisition_id || undefined,
        warehouse_id: formData.warehouse_id,
      }
      await materialIssueApi.updateHeader(issueId, payload)
      showToast('Material Issue header updated successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to update Material Issue header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Header delete workflows
  const handleDeleteSuccess = useCallback(() => {
    showToast('Material Issue deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/material-issue?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  const projectOptions = useOpt(projects, 'project_code', 'project_name')
  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)
  const requisitionOptions = useOpt(requisitions, 'id', 'requisition_no')
  const costCenterOptions = useOpt(costCenters, 'id', 'cost_center_name')

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Material Issue Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      >
        <PageTitle title={isEditing ? 'Edit Material Issue' : 'Material Issue Details'} />

      <DetailsPageHeader
        record={details}
        can={can}
        api={materialIssueApi}
        modelName="Material Issue"
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        exportPdfInNewTab
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.warehouse_id || !formData.issue_date}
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
                    <DetailsFormField label="Project" xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={projectOptions}
                        value={formData.project_code}
                        onChange={(e) => handleProjectChange(e.target.value)}
                        placeholder="Select Project"
                        showIcon={false}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Warehouse" required xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={warehouseOptions}
                        value={formData.warehouse_id}
                        onChange={(e) => handleFormChange('warehouse_id', e.target.value)}
                        placeholder="Select Warehouse"
                        showIcon={false}
                        disabled={!formData.project_code}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Cost Center" xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={costCenterOptions}
                        value={formData.cost_center_id}
                        onChange={(e) => handleFormChange('cost_center_id', e.target.value)}
                        placeholder="Select Cost Center"
                        showIcon={false}
                        disabled={!formData.project_code}
                      />
                    </DetailsFormField>

                    <DetailsFormField label="Requisition Seed" xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        options={requisitionOptions}
                        value={formData.requisition_id}
                        onChange={(e) => handleRequisitionChange(e.target.value)}
                        placeholder="Select Requisition"
                        showIcon={false}
                        disabled={!formData.project_code}
                      />
                    </DetailsFormField>

                    <DetailsFormField
                      label="Issue Date"
                      required
                      xl={4}
                      lg={6}
                      sm={12}
                      type="date"
                      value={formData.issue_date}
                      onChange={(e) => handleFormChange('issue_date', e.target.value)}
                    />

                    <DetailsFormField
                      label="Purpose"
                      xl={4}
                      lg={6}
                      sm={12}
                      type="text"
                      value={formData.purpose}
                      onChange={(e) => handleFormChange('purpose', e.target.value)}
                      placeholder="Purpose of issue"
                    />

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
              <DetailsField label="Issue Number" value={details?.issue_no} fontMonospace />
              <DetailsField label="Status">
                <Badge
                  bg={
                    details?.status === 'APPROVED' ? 'success' :
                      details?.status === 'PENDING_APPROVAL' ? 'warning' :
                        details?.status === 'REJECTED' ? 'danger' : 'secondary'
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
              <DetailsField label="Project">
                {details?.project ? (
                  <Link
                    href={`/project-management/project/${details.project}?company_id=${details.company || searchParams.get('company') || ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark text-decoration-none"
                    style={{ whiteSpace: 'normal' }}
                    title="Click to view Project Details"
                  >
                    {details?.project_name || '—'}
                    <span className="font-monospace text-primary">{details.project}</span>
                  </Link>
                ) : (
                  '—'
                )}
              </DetailsField>
              <DetailsField label="Cost Center" value={details?.cost_center_name} />
              <DetailsField label="Requisition">
                {details?.requisition ? (
                  <Link
                    href={`/requisition-management/requisition-details/${details.requisition}?from=material-issue&issueId=${details.id}&company=${details.company || ''}`}
                    className="text-primary fw-semibold font-monospace fs-13"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {details.requisition_no || details.requisition}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailsField>
              {/* Receipt provenance — set when the issue was raised from a GRN, or
                  derived at approval from the stock actually consumed. */}
              <DetailsField label="Source GRN">
                {details?.source_grn ? (
                  <Link
                    href={`/inventory-management/manage-meterials-received/${details.source_grn}?company=${details.company || ''}`}
                    className="text-primary fw-semibold font-monospace fs-13"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {details.source_grn_no || details.source_grn}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailsField>
              <DetailsField label="Purchase Order">
                {details?.purchase_order ? (
                  <Link
                    href={`/procurement-management/purchase-order/${details.purchase_order}?company=${details.company || ''}`}
                    className="text-primary fw-semibold font-monospace fs-13"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {details.purchase_order_no || details.purchase_order}
                  </Link>
                ) : (
                  '—'
                )}
              </DetailsField>
              <DetailsField label="Issue Date" value={details?.issue_date ? new Date(details.issue_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              <DetailsField label="Issued By" value={details?.issued_by} />
              <DetailsField label="Total Consumed Value" value={details?.issue_value_base} fontMonospace />
              {details?.approved_by && <DetailsField label="Approved By" value={details.approved_by} />}
              {details?.approved_at && <DetailsField label="Approved At" value={new Date(details.approved_at).toLocaleDateString('en-GB')} fontMonospace />}
              {details?.journal_entry && (
                <DetailsField label="Accounting Voucher" fontMonospace>
                  <span className="d-inline-flex align-items-center gap-2">
                    <Link
                      href={`/accounting/voucher-details/${details.journal_entry}?from=material-issue&issueId=${details.id}&company=${details.company || ''}`}
                      className="text-primary fw-semibold font-monospace fs-13"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {details.journal_doc_no || 'View voucher'}
                    </Link>
                    {details?.journal_entry_status && (
                      <Badge bg={details.journal_entry_status === 'POSTED' ? 'success' : 'secondary'} className="fs-11">
                        {details.journal_entry_status === 'DRAFT' ? 'Draft (auto)' : details.journal_entry_status}
                      </Badge>
                    )}
                  </span>
                </DetailsField>
              )}
              <DetailsField label="Purpose" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.purpose || '—'}</span>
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
                    modelName="materialissue"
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

            <LineItemsTable
              data={details?.line_items || []}
              isDraft={isDraft}
              canUpdate={can.update}
              companyId={details?.company}
              projectCode={details?.project}
              requisitionId={details?.requisition}
              sourceGrnId={details?.source_grn}
              warehouseId={details?.warehouse}
              issueId={details?.id}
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

export default MaterialIssueDetailsPage
