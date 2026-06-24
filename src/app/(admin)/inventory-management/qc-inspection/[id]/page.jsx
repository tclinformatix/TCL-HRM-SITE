'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Spinner, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import AppButton from '@/components/AppButton'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { qcApi } from '../utils/qcApi'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import { showToast } from '@/utils/toast'
import { QcLineItemsSection } from '../components/QcLineItemsSection'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const QcDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const qcId = params?.id

  const [showRecordConfirm, setShowRecordConfirm] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)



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

  // Options array for line item dispositions
  const [dispositions, setDispositions] = useState([])
  const [lineItemsData, setLineItemsData] = useState([])
  const [searchText, setSearchText] = useState('')

  const loadDropdownOptions = useCallback(async (companyId) => {
    if (!companyId) return
    try {
      const utils = await qcApi.getUtils(companyId)
      const dispOptions = Object.entries(utils?.qc_line_disposition || {}).map(([key, value]) => ({
        value: key,
        label: value,
      }))
      setDispositions(dispOptions)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load disposition options.', 'danger')
      }
    }
  }, [])

  const loadDetails = useCallback(async () => {
    if (!qcId) return
    setPageLoading(true)
    try {
      const response = await qcApi.getDetails(qcId)
      const data = response?.data || response
      setDetails(data)

      // Initialize line items editable data
      setLineItemsData(
        (data?.line_items || []).map((line) => ({
          ...line,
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
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load QC Inspection details.', 'danger')
      }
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

  const handleCancelEdit = () => {
    if (details) {
      setLineItemsData(
        (details.line_items || []).map((line) => ({
          ...line,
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

    setShowRecordConfirm(true)
  }

  const handleConfirmRecordResult = async () => {
    setShowRecordConfirm(false)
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
        inspection_type: details?.inspection_type || 'FULL',
        overall_remarks: details?.overall_remarks || null,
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
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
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

  // Client side filtration for line items search
  const filteredLineItems = useMemo(() => {
    if (!searchText.trim()) return lineItemsData
    const q = searchText.toLowerCase()
    return lineItemsData.filter((li) => {
      const matchText = (
        (li.item_name || '') + ' ' +
        (li.item_sku || '') + ' ' +
        (li.remarks || '') + ' ' +
        (li.defect_reason || '') + ' ' +
        (li.disposition_display || li.disposition || '')
      ).toLowerCase()

      const matchQty = (
        String(li.received_quantity || '') + ' ' +
        String(li.inspected_quantity || '') + ' ' +
        String(li.accepted_quantity || '') + ' ' +
        String(li.rejected_quantity || '')
      )

      return matchText.includes(q) || matchQty.includes(q)
    })
  }, [lineItemsData, searchText])

  const statusLabel = details?.status_display || details?.status
  const showSignatoryCard = details?.signatory_details && Object.keys(details.signatory_details).length > 0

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
        title="QC Inspection Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="qc-inspection" requiredAction="view">
      <PageTitle title="QC Inspection Details" />

      <DetailsPageHeader
        title={details?.qc_no || 'QC Inspection Details'}
        subTitle={details?.grn_no ? `GRN: ${details.grn_no}` : ''}
        onBack={handleBack}
        extraActions={
          details?.can_submit && can.submit && (
            <AppButton
              variant="success"
              size="sm"
              className="d-inline-flex align-items-center text-nowrap gap-1"
              onClick={handleSubmitApproval}
              disabled={submitting}>
              {submitting && <Spinner animation="border" size="sm" className="me-1" />}
              <span>Submit</span>
            </AppButton>
          )
        }
        canHistory={can.auditView}
        historyFetchData={() => qcApi.getHistory(qcId)}
        historyModelName={`QC Inspection: ${details?.qc_no || ''}`}
      />

      <Row className="g-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            <DetailsCard title="QC Inspection Overview" isEditing={false}>
              <DetailsField label="QC Number" value={details?.qc_no} fontMonospace />
              <DetailsField label="Status">
                <Badge bg={
                  details?.status === 'APPROVED' ? 'success' :
                    details?.status === 'PENDING_APPROVAL' ? 'warning' :
                      details?.status === 'REJECTED' ? 'danger' : 'secondary'
                } className="fw-semibold">
                  {statusLabel}
                </Badge>
              </DetailsField>
              <DetailsField label="Inspection Type" value={details?.inspection_type_display || details?.inspection_type} />
              <DetailsField label="GRN Number" value={details?.grn_no} fontMonospace />
              <DetailsField label="Supplier" value={details?.supplier_name} />
              <DetailsField label="Warehouse" value={details?.warehouse_name} />
              <DetailsField label="Inspected By" value={details?.inspected_by_name} />
              <DetailsField label="Inspected At" value={details?.inspected_at ? new Date(details.inspected_at).toLocaleDateString('en-GB') : '—'} fontMonospace />
              {details?.approved_by_name && (
                <DetailsField label="Approved By" value={details.approved_by_name} />
              )}
              {details?.approved_at && (
                <DetailsField label="Approved At" value={new Date(details.approved_at).toLocaleDateString('en-GB')} fontMonospace />
              )}
              <DetailsField label="Overall Remarks" xl={12} lg={12} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.overall_remarks || '—'}</span>
              </DetailsField>
            </DetailsCard>

            <QcLineItemsSection
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              setLineItemsData={setLineItemsData}
              filteredLineItems={filteredLineItems}
              dispositionOptions={dispositions}
              submitting={submitting}
              searchText={searchText}
              setSearchText={setSearchText}
              canUpdate={can.update}
              status={details?.status}
              handleSubmitEdit={handleSubmitEdit}
              handleCancelEdit={handleCancelEdit}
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


      <ActionConfirmModal
        show={showRecordConfirm}
        onHide={() => setShowRecordConfirm(false)}
        onConfirm={handleConfirmRecordResult}
        actionName="Record"
        variant="success"
        message="Are you sure you want to record these QC Inspection results?"
        submitting={submitting}
      />

      <ActionConfirmModal
        show={showSubmitConfirm}
        onHide={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmitApproval}
        actionName="Submit"
        variant="success"
        message="Are you sure you want to submit this QC Inspection for approval?"
        submitting={submitting}
      />

    </PageAccessGuard>
  )
}

export default QcDetailsPage
