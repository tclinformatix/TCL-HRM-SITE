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

import { materialIssueApi } from '../utils/materialIssueApi'
import LineItemsTable from '../components/LineItemsTable'
import LineEditorModal from '../components/LineEditorModal'

const MaterialIssueDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const issueId = params?.id

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'material-issue': ['view', 'create', 'update', 'delete', 'audit-view', 'submit'],
  })

  const can = useMemo(() => ({
    view: hasPermission('material-issue', 'view'),
    update: hasPermission('material-issue', 'update'),
    delete: hasPermission('material-issue', 'delete'),
    auditView: hasPermission('material-issue', 'audit-view'),
    submit: hasPermission('material-issue', 'submit'),
  }), [hasPermission])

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

  // Line editing states
  const [showLineModal, setShowLineModal] = useState(false)
  const [selectedLine, setSelectedLine] = useState(null)
  const [lineSubmitting, setLineSubmitting] = useState(false)

  // Header confirm actions states
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [showReverseConfirm, setShowReverseConfirm] = useState(false)
  const [reversalReason, setReversalReason] = useState('')

  // Line delete states
  const [showDeleteLineConfirm, setShowDeleteLineConfirm] = useState(false)
  const [lineToDelete, setLineToDelete] = useState(null)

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

  // Submit approval workflow
  const handleSubmitApproval = () => {
    // ATP check - requires >=1 line item and cost_center
    if (!details?.line_items || details.line_items.length === 0) {
      showToast('Cannot submit: Material Issue must contain at least 1 line item.', 'warning')
      return
    }
    if (!details?.cost_center) {
      showToast('Cannot submit: A Cost Center must be selected on the header before submitting.', 'warning')
      return
    }
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
    setSubmitting(true)
    try {
      await materialIssueApi.submitApproval(issueId)
      showToast('Material Issue submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit Material Issue.', 'danger')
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
      await materialIssueApi.reverse(issueId, reversalReason.trim())
      showToast('Material Issue reversed successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to reverse Material Issue.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Line CRUD workflows
  const handleAddLineClick = () => {
    setSelectedLine(null)
    setShowLineModal(true)
  }

  const handleEditLineClick = (line) => {
    setSelectedLine(line)
    setShowLineModal(true)
  }

  const handleLineSubmit = async (payload) => {
    setLineSubmitting(true)
    try {
      if (selectedLine) {
        await materialIssueApi.updateLine(issueId, selectedLine.id, payload)
        showToast('Line item updated successfully.', 'success')
      } else {
        await materialIssueApi.addLine(issueId, payload)
        showToast('Line item added successfully.', 'success')
      }
      setShowLineModal(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to save line item.', 'danger')
    } finally {
      setLineSubmitting(false)
    }
  }

  const handleDeleteLineClick = (line) => {
    setLineToDelete(line)
    setShowDeleteLineConfirm(true)
  }

  const handleConfirmDeleteLine = async () => {
    if (!lineToDelete) return
    setShowDeleteLineConfirm(false)
    setLineSubmitting(true)
    try {
      await materialIssueApi.deleteLine(issueId, lineToDelete.id)
      showToast('Line item deleted successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setLineSubmitting(false)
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
        title="Material Issue Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="material-issue" requiredAction="view">
      <PageTitle title={isEditing ? 'Edit Material Issue' : 'Material Issue Details'} />

      <DetailsPageHeader
        title={details?.issue_no || 'Material Issue Details'}
        subTitle={details?.warehouse_name ? `Warehouse: ${details.warehouse_name}` : ''}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        editLabel="Edit Header"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.warehouse_id || !formData.issue_date}
        canDelete={can.delete && isDraft}
        canHistory={can.auditView}
        onDelete={() => materialIssueApi.deleteIssue(issueId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => materialIssueApi.getHistory(issueId)}
        historyModelName={`Material Issue: ${details?.issue_no || ''}`}
        deleteTitle="Delete Material Issue"
        deleteMessage="Are you sure you want to permanently delete this material issue?"
        deleteItemName={details?.issue_no}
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
            {details?.can_reverse && (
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
                        label="Project"
                        options={projectOptions}
                        value={formData.project_code}
                        onChange={(e) => handleProjectChange(e.target.value)}
                        placeholder="Select Project"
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
                        disabled={!formData.project_code}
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
                        disabled={!formData.project_code}
                      />
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Requisition Seed"
                        options={requisitionOptions}
                        value={formData.requisition_id}
                        onChange={(e) => handleRequisitionChange(e.target.value)}
                        placeholder="Select Requisition"
                        showIcon={false}
                        disabled={!formData.project_code}
                      />
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Issue Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          value={formData.issue_date}
                          onChange={(e) => handleFormChange('issue_date', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Purpose</Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.purpose}
                          onChange={(e) => handleFormChange('purpose', e.target.value)}
                          placeholder="Purpose of issue"
                        />
                      </Form.Group>
                    </Col>
                    <Col xl={12}>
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
              <DetailsField label="Warehouse" value={details?.warehouse_name} />
              <DetailsField
                label="Project"
                value={details?.project ? `${details.project} - ${details.project_name || ''}` : '—'}
              />
              <DetailsField label="Cost Center" value={details?.cost_center_name} />
              <DetailsField label="Requisition">
                {details?.requisition ? (
                  <Link
                    href={`/requisition-management/requisition-details/${details.requisition}?from=material-issue&issueId=${details.id}&company=${details.company || ''}`}
                    className="text-primary fw-semibold font-monospace"
                  >
                    {details.requisition}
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
                <DetailsField label="Journal Entry">
                  <Link
                    href={`/accounting/voucher-details/${details.journal_entry}?from=material-issue&issueId=${details.id}&company=${details.company || ''}`}
                    className="text-primary fw-semibold font-monospace"
                  >
                    {details.journal_entry}
                  </Link>
                </DetailsField>
              )}
              <DetailsField label="Purpose" xl={6} lg={6} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.purpose || '—'}</span>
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
              onAddClick={handleAddLineClick}
              onEditClick={handleEditLineClick}
              onDeleteClick={handleDeleteLineClick}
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
              modelName="materialissue"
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

      {/* Line Editor Add/Edit Modal */}
      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={details?.company}
        projectCode={details?.project}
        requisitionId={details?.requisition}
        lineItem={selectedLine}
        submitting={lineSubmitting}
      />

      {/* Delete Line Confirmation Modal */}
      <ActionConfirmModal
        show={showDeleteLineConfirm}
        onHide={() => {
          setShowDeleteLineConfirm(false)
          setLineToDelete(null)
        }}
        onConfirm={handleConfirmDeleteLine}
        actionName="Delete"
        variant="danger"
        message={`Are you sure you want to delete this line item from the issue list?`}
        submitting={lineSubmitting}
      />

      {/* Submit Approval Confirmation Modal */}
      <ActionConfirmModal
        show={showSubmitConfirm}
        onHide={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmitApproval}
        actionName="Submit"
        variant="success"
        message="Are you sure you want to submit this Material Issue for approval? Once submitted, the requested quantity will be soft-reserved."
        submitting={submitting}
      />

      {/* Reverse Confirmation Modal */}
      <Modal show={showReverseConfirm} onHide={() => !submitting && setShowReverseConfirm(false)} centered>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold text-danger">Reverse Material Issue</Modal.Title>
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
              placeholder="Provide reason for reversing this approved issue"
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

export default MaterialIssueDetailsPage
