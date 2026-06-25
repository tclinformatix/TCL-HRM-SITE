'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Form, Badge, Spinner, Modal } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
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

import { stockTransferApi } from '../utils/stockTransferApi'
import LineItemsTable from '../components/LineItemsTable'
import LineEditorModal from '../components/LineEditorModal'

const StockTransferDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const transferId = params?.id

  // Permission settings
  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'stock-transfer': ['view', 'create', 'update', 'delete', 'audit-view', 'submit', 'reverse'],
  })

  const can = useMemo(() => ({
    view: hasPermission('stock-transfer', 'view'),
    update: hasPermission('stock-transfer', 'update'),
    delete: hasPermission('stock-transfer', 'delete'),
    auditView: hasPermission('stock-transfer', 'audit-view'),
    submit: hasPermission('stock-transfer', 'submit'),
    reverse: hasPermission('stock-transfer', 'reverse'),
  }), [hasPermission])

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

  // Submit approval workflow
  const handleSubmitApproval = () => {
    if (!details?.line_items || details.line_items.length === 0) {
      showToast('Cannot submit: Stock Transfer must contain at least 1 line item.', 'warning')
      return
    }
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
    setSubmitting(true)
    try {
      await stockTransferApi.submitApproval(transferId)
      showToast('Stock Transfer submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit Stock Transfer.', 'danger')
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
      await stockTransferApi.reverse(transferId, reversalReason.trim())
      showToast('Stock Transfer reversed successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to reverse Stock Transfer.', 'danger')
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
        await stockTransferApi.updateLine(transferId, selectedLine.id, payload)
        showToast('Line item updated successfully.', 'success')
      } else {
        await stockTransferApi.addLine(transferId, payload)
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
      await stockTransferApi.deleteLine(transferId, lineToDelete.id)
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
    showToast('Stock Transfer deleted successfully.', 'success')
    const defaultCompany = details?.company || searchParams.get('company') || ''
    router.push(`/inventory-management/stock-transfer?company=${defaultCompany}`)
  }, [details?.company, router, searchParams])

  const warehouseOptions = useOpt(warehouses, 'id', (w) => w.code ? `${w.code} - ${w.name}` : w.name)

  const statusLabel = details?.status_display || details?.status
  const isDraft = details?.status === 'DRAFT'
  const showSignatories = details?.signatory_details && Object.keys(details.signatory_details).length > 0

  const isSameWarehouse = formData.source_warehouse_id && formData.destination_warehouse_id && String(formData.source_warehouse_id) === String(formData.destination_warehouse_id)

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
        title="Stock Transfer Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details…'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="stock-transfer" requiredAction="view">
      <PageTitle title={isEditing ? 'Edit Stock Transfer' : 'Stock Transfer Details'} />

      <DetailsPageHeader
        title={details?.transfer_no || 'Stock Transfer Details'}
        subTitle={details?.source_warehouse_name ? `From: ${details.source_warehouse_name} → To: ${details.destination_warehouse_name}` : ''}
        onBack={handleBack}
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        canUpdate={can.update && isDraft}
        editLabel="Edit Header"
        submitting={submitting}
        onSubmitEdit={handleSubmitEdit}
        onCancelEdit={handleCancelEdit}
        saveDisabled={!formData.source_warehouse_id || !formData.destination_warehouse_id || isSameWarehouse || !formData.transfer_date}
        canDelete={can.delete && isDraft}
        canHistory={can.auditView}
        onDelete={() => stockTransferApi.deleteTransfer(transferId)}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => stockTransferApi.getHistory(transferId)}
        historyModelName={`Stock Transfer: ${details?.transfer_no || ''}`}
        deleteTitle="Delete Stock Transfer"
        deleteMessage="Are you sure you want to permanently delete this stock transfer?"
        deleteItemName={details?.transfer_no}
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
                        label="Source Warehouse"
                        required
                        options={warehouseOptions}
                        value={formData.source_warehouse_id}
                        onChange={(e) => handleFormChange('source_warehouse_id', e.target.value)}
                        placeholder="Select Source Warehouse"
                        showIcon={false}
                      />
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <UniversalSearchableDropdown
                        label="Destination Warehouse"
                        required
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
                    </Col>
                    <Col xl={4} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">
                          Transfer Date <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="date"
                          value={formData.transfer_date}
                          onChange={(e) => handleFormChange('transfer_date', e.target.value)}
                          required
                        />
                      </Form.Group>
                    </Col>
                    <Col xl={6} lg={6} sm={12}>
                      <Form.Group>
                        <Form.Label className="text-muted fs-12 mb-1">Reason</Form.Label>
                        <Form.Control
                          type="text"
                          value={formData.reason}
                          onChange={(e) => handleFormChange('reason', e.target.value)}
                          placeholder="Reason for transfer"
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
              <DetailsField label="Source Warehouse" value={details?.source_warehouse_name} />
              <DetailsField label="Destination Warehouse" value={details?.destination_warehouse_name} />
              <DetailsField label="Transfer Date" value={details?.transfer_date ? new Date(details.transfer_date).toLocaleDateString('en-GB') : '—'} fontMonospace />
              <DetailsField label="Transferred By" value={details?.transferred_by} />
              <DetailsField label="Transfer Value (Base)" value={details?.transfer_value_base} fontMonospace />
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
            </DetailsCard>

            {/* Line Items Card */}
            <LineItemsTable
              data={details?.line_items || []}
              isDraft={isDraft}
              canUpdate={can.update}
              companyId={details?.company}
              sourceWarehouseId={details?.source_warehouse}
              destinationWarehouseId={details?.destination_warehouse}
              transferId={details?.id}
              onRefresh={loadDetails}
              onAddClick={handleAddLineClick}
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
              modelName="stocktransfer"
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

      {/* Line Editor Add Modal */}
      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={details?.company}
        sourceWarehouseId={details?.source_warehouse}
        destinationWarehouseId={details?.destination_warehouse}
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
        message="Are you sure you want to delete this line item from the transfer list?"
        submitting={lineSubmitting}
      />

      {/* Submit Approval Confirmation Modal */}
      <ActionConfirmModal
        show={showSubmitConfirm}
        onHide={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmitApproval}
        actionName="Submit"
        variant="success"
        message="Are you sure you want to submit this Stock Transfer for approval?"
        submitting={submitting}
      />

      {/* Reverse Confirmation Modal */}
      <Modal show={showReverseConfirm} onHide={() => !submitting && setShowReverseConfirm(false)} centered>
        <Modal.Header closeButton={!submitting}>
          <Modal.Title className="fs-16 fw-semibold text-danger">Reverse Stock Transfer</Modal.Title>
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
              placeholder="Provide reason for reversing this stock transfer"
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

export default StockTransferDetailsPage
