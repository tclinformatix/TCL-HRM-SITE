'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, CardHeader, Col, Row, Form, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import BackButton from '@/components/BackButton'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { qcApi } from '../utils/qcApi'
import { showToast } from '@/utils/toast'
import { QcLineItemsSection } from '../components/QcLineItemsSection'

const QcDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const qcId = params?.id

  const recordHistory = useModal()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'qc-inspection': ['view', 'update', 'delete', 'audit-view', 'submit'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('qc-inspection', 'view'),
      update: hasPermission('qc-inspection', 'update'),
      delete: hasPermission('qc-inspection', 'delete'),
      auditView: hasPermission('qc-inspection', 'audit-view'),
      submit: hasPermission('qc-inspection', 'submit'),
    }),
    [hasPermission],
  )

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Options arrays for edit dropdowns
  const [inspectionTypes, setInspectionTypes] = useState([])
  const [dispositions, setDispositions] = useState([])

  // Edit form states
  const [formData, setFormData] = useState({
    inspection_type: '',
    overall_remarks: '',
  })

  const [lineItemsData, setLineItemsData] = useState([])

  const loadDropdownOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await qcApi.getUtils(companyId)
      
      const types = Object.entries(utils?.qc_inspection_type || {}).map(([key, value]) => ({
        value: key,
        label: value,
      }))
      setInspectionTypes(types)

      const dispOptions = Object.entries(utils?.qc_line_disposition || {}).map(([key, value]) => ({
        value: key,
        label: value,
      }))
      setDispositions(dispOptions)
    } catch (err) {
      showToast(err.message || 'Failed to load options.', 'danger')
    }
  }, [])

  const loadDetails = useCallback(async () => {
    if (!qcId) return
    setPageLoading(true)
    try {
      const response = await qcApi.getDetails(qcId)
      const data = response?.data || response
      setDetails(data)

      // Initialize form data
      setFormData({
        inspection_type: data?.inspection_type || '',
        overall_remarks: data?.overall_remarks || '',
      })

      // Initialize line items editable data
      setLineItemsData(
        (data?.line_items || []).map((line) => ({
          line_id: line.id,
          item_name: line.item_name,
          item_sku: line.item_sku,
          received_quantity: line.received_quantity || '0.000',
          inspected_quantity: line.inspected_quantity || '',
          accepted_quantity: line.accepted_quantity || '',
          rejected_quantity: line.rejected_quantity || '',
          disposition: line.disposition || '',
          disposition_display: line.disposition_display || '',
          defect_reason: line.defect_reason || '',
          price_adjustment: line.price_adjustment || '0.000',
          remarks: line.remarks || '',
        }))
      )

      const compId = searchParams.get('company') || data?.company_id
      if (compId) {
        await loadDropdownOptions(compId)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load QC Inspection details.', 'danger')
    } finally {
      setPageLoading(false)
    }
  }, [qcId, searchParams, loadDropdownOptions])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = searchParams.get('company') || details?.company_id || ''
    router.push(`/inventory-management/qc-inspection?company=${defaultCompany}`)
  }

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const handleCancelEdit = () => {
    if (details) {
      setFormData({
        inspection_type: details.inspection_type || '',
        overall_remarks: details.overall_remarks || '',
      })
      setLineItemsData(
        (details.line_items || []).map((line) => ({
          line_id: line.id,
          item_name: line.item_name,
          item_sku: line.item_sku,
          received_quantity: line.received_quantity || '0.000',
          inspected_quantity: line.inspected_quantity || '',
          accepted_quantity: line.accepted_quantity || '',
          rejected_quantity: line.rejected_quantity || '',
          disposition: line.disposition || '',
          disposition_display: line.disposition_display || '',
          defect_reason: line.defect_reason || '',
          price_adjustment: line.price_adjustment || '0.000',
          remarks: line.remarks || '',
        }))
      )
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    e.preventDefault()

    if (!formData.inspection_type) {
      showToast('Inspection Type is required.', 'warning')
      return
    }

    // Validate line items
    for (const line of lineItemsData) {
      const inspected = Number(line.inspected_quantity || 0)
      const accepted = Number(line.accepted_quantity || 0)
      const rejected = Number(line.rejected_quantity || 0)
      const received = Number(line.received_quantity || 0)

      if (isNaN(inspected) || inspected < 0) {
        showToast(`Please enter a valid inspected quantity for "${line.item_name}".`, 'warning')
        return
      }
      if (isNaN(accepted) || accepted < 0) {
        showToast(`Please enter a valid accepted quantity for "${line.item_name}".`, 'warning')
        return
      }
      if (isNaN(rejected) || rejected < 0) {
        showToast(`Please enter a valid rejected quantity for "${line.item_name}".`, 'warning')
        return
      }
      if (inspected > received) {
        showToast(`Inspected quantity for "${line.item_name}" cannot exceed received quantity (${received}).`, 'warning')
        return
      }
      // Sum of accepted + rejected must equal inspected
      if (Math.abs(accepted + rejected - inspected) > 0.0001) {
        showToast(
          `The sum of accepted and rejected quantities (${accepted + rejected}) must equal the inspected quantity (${inspected}) for "${line.item_name}".`,
          'warning'
        )
        return
      }
      if (inspected > 0 && !line.disposition) {
        showToast(`Please select a disposition for "${line.item_name}" since it has been inspected.`, 'warning')
        return
      }
    }

    setSubmitting(true)
    try {
      const linesPayload = lineItemsData.map((line) => ({
        line_id: Number(line.line_id),
        inspected_quantity: Number(line.inspected_quantity),
        accepted_quantity: Number(line.accepted_quantity),
        rejected_quantity: Number(line.rejected_quantity),
        disposition: line.disposition || null,
        defect_reason: line.defect_reason ? line.defect_reason.trim() : null,
        price_adjustment: line.price_adjustment ? Number(line.price_adjustment) : 0,
        remarks: line.remarks ? line.remarks.trim() : null,
      }))

      const payload = {
        inspection_type: formData.inspection_type,
        overall_remarks: formData.overall_remarks ? formData.overall_remarks.trim() : null,
        lines: linesPayload,
      }

      await qcApi.recordResult(qcId, payload)
      showToast('QC Inspection results recorded successfully.', 'success')
      setIsEditing(false)
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to record QC results.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Signatory workflows / Submit Approval
  const handleSubmitApproval = async () => {
    setSubmitting(true)
    try {
      await qcApi.submitApproval(qcId)
      showToast('QC Inspection record submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit approval.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const isDraft = details?.status === 'DRAFT'
  const statusLabel = details?.status_display || details?.status
  const showSignatoryCard = details?.signatory_details && Object.keys(details.signatory_details).length > 0

  if (permissionsLoading || pageLoading) {
    return (
      <LoadingComponent
        subName="Inventory Management"
        title="QC Inspection Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="qc-inspection" requiredAction="view">
      <PageTitle subName="Inventory Management" title={isEditing ? 'Edit QC Inspection' : 'QC Inspection Details'} />

      <Row className="mb-3">
        <Col xl={12}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-3 flex-nowrap">
              <BackButton onClick={handleBack} />
              <div>
                <h5 className="mb-0">{isEditing ? `Edit: ${details?.qc_no}` : details?.qc_no || 'QC Inspection Details'}</h5>
                <small className="text-muted font-monospace">{details?.grn_no ? `GRN: ${details.grn_no}` : ''}</small>
              </div>
            </div>

            <div className="d-flex flex-nowrap align-items-center justify-content-end gap-2">
              {!isEditing ? (
                <>
                  {isDraft && can.update && (
                    <AppButton
                      variant="soft-warning"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={() => setIsEditing(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="fs-16" />
                      Edit QC
                    </AppButton>
                  )}
                  {details?.can_submit && can.submit && (
                    <AppButton
                      variant="success"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap gap-1"
                      onClick={handleSubmitApproval}
                      disabled={submitting}>
                      {submitting && <Spinner animation="border" size="sm" className="me-1" />}
                      <span>Submit for Approval</span>
                    </AppButton>
                  )}
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      className="d-inline-flex align-items-center text-nowrap"
                      onClick={recordHistory.show}>
                      <IconifyIcon icon="solar:history-broken" className="fs-16" />
                      History
                    </AppButton>
                  )}
                </>
              ) : (
                <>
                  <AppButton
                    variant="primary"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap gap-1"
                    onClick={handleSubmitEdit}
                    disabled={submitting}>
                    {submitting ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      <IconifyIcon icon="solar:diskette-broken" className="fs-16" />
                    )}
                    <span>Save Changes</span>
                  </AppButton>
                  <AppButton
                    variant="light"
                    size="sm"
                    className="d-inline-flex align-items-center text-nowrap"
                    onClick={handleCancelEdit}
                    disabled={submitting}>
                    Cancel
                  </AppButton>
                </>
              )}
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            <Card>
              <CardHeader className="py-2 border-bottom">
                <h6 className="mb-0">QC Inspection Overview</h6>
              </CardHeader>
              <CardBody className="p-3">
                {!isEditing ? (
                  /* High-Density Overview/Metadata Grid */
                  <Row className="gy-3 gx-3">
                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">QC Number</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.qc_no || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Status</span>
                      <div>
                        <Badge bg={
                          details?.status === 'APPROVED' ? 'success' :
                          details?.status === 'PENDING_APPROVAL' ? 'warning' :
                          details?.status === 'REJECTED' ? 'danger' : 'secondary'
                        } className="fw-semibold">
                          {statusLabel}
                        </Badge>
                      </div>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Inspection Type</span>
                      <span className="text-dark fw-semibold fs-13">{details?.inspection_type_display || details?.inspection_type || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">GRN Number</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">{details?.grn_no || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Supplier</span>
                      <span className="text-dark fw-semibold fs-13">{details?.supplier_name || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Warehouse</span>
                      <span className="text-dark fw-semibold fs-13">{details?.warehouse_name || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Inspected By</span>
                      <span className="text-dark fw-semibold fs-13">{details?.inspected_by_name || '—'}</span>
                    </Col>

                    <Col xl={3} lg={4} sm={6}>
                      <span className="text-muted fs-12 mb-1 d-block">Inspected At</span>
                      <span className="text-dark fw-semibold fs-13 font-monospace">
                        {details?.inspected_at ? new Date(details.inspected_at).toLocaleDateString('en-GB') : '—'}
                      </span>
                    </Col>

                    {details?.approved_by_name && (
                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted fs-12 mb-1 d-block">Approved By</span>
                        <span className="text-dark fw-semibold fs-13">{details.approved_by_name}</span>
                      </Col>
                    )}

                    {details?.approved_at && (
                      <Col xl={3} lg={4} sm={6}>
                        <span className="text-muted fs-12 mb-1 d-block">Approved At</span>
                        <span className="text-dark fw-semibold fs-13 font-monospace">
                          {new Date(details.approved_at).toLocaleDateString('en-GB')}
                        </span>
                      </Col>
                    )}

                    <Col xl={12}>
                      <span className="text-muted fs-12 mb-1 d-block">Overall Remarks</span>
                      <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.overall_remarks || '—'}</span>
                    </Col>
                  </Row>
                ) : (
                  /* Editable Form Grid */
                  <Form onSubmit={handleSubmitEdit}>
                    <Row className="g-3">
                      <Col xl={4} lg={6} sm={12}>
                        <UniversalSearchableDropdown
                          label="Inspection Type"
                          required
                          options={inspectionTypes}
                          value={formData.inspection_type}
                          onChange={(e) => handleFormChange('inspection_type', e.target.value)}
                          placeholder="Select Inspection Type"
                          showIcon={false}
                        />
                      </Col>

                      <Col xl={12}>
                        <Form.Group>
                          <Form.Label className="text-muted fs-12 mb-1">Overall Remarks</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.overall_remarks}
                            onChange={(e) => handleFormChange('overall_remarks', e.target.value)}
                            placeholder="Enter overall remarks..."
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                  </Form>
                )}
              </CardBody>
            </Card>

            <QcLineItemsSection
              isEditing={isEditing}
              lineItemsData={lineItemsData}
              setLineItemsData={setLineItemsData}
              dispositionOptions={dispositions}
              submitting={submitting}
            />
          </div>
        </Col>

        {showSignatoryCard && (
          <Col xs={12}>
            <SignatoryCard
              signatory_details={details.signatory_details ?? {}}
              signatory_history={details.signatory_history ?? {}}
              objectId={details.id}
              modelName="qcinspection"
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

      <RecordHistoryModal
        show={recordHistory.open}
        onHide={recordHistory.hide}
        fetchData={() => qcApi.getHistory(qcId)}
        modelName={`QC Inspection: ${details?.qc_no || ''}`}
      />
    </PageAccessGuard>
  )
}

export default QcDetailsPage
