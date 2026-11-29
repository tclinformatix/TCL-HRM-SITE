'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import useModulePermissions from '@/hooks/useModulePermissions'
import { qcApi } from '../utils/qcApi'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import { showToast } from '@/utils/toast'
import { QcLineItemsSection } from '../components/QcLineItemsSection'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SubmitReverseButtons from '@/components/legacy/SubmitReverseButtons'
import Link from 'next/link'
import StatusBadge from '@/components/ui/StatusBadge'

const QcDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const qcId = params?.id

  const [showRecordConfirm, setShowRecordConfirm] = useState(false)

  const { loading: permissionsLoading, can } = useModulePermissions('qc-inspection', [
    'view', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit'
  ])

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
      const utils = await qcApi.getUtils({ static: 'true' })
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

  return (
    <PageAccessGuard featureName="qc-inspection" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="QC Inspection Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="QC Inspection Details" />

        <DetailsPageHeader
          record={details}
          title={details?.qc_no}
          can={can}
          api={qcApi}
          modelName="QC Inspection"
          exportPdfInNewTab
          onBack={handleBack}
          onWorkflowSuccess={loadDetails}
        />

        <Row className="g-3">
          <Col xs={12}>
            <div className="d-flex flex-column gap-3">
              <DetailsCard title="QC Inspection Overview" isEditing={false}>
                <DetailsField label="QC Number" value={details?.qc_no} fontMonospace />
                <DetailsField label="Status">
                  <StatusBadge value={details?.status} status_display={details?.status_display} />
                </DetailsField>
                <DetailsField label="Inspection Type" value={details?.inspection_type_display || details?.inspection_type} />
                <DetailsField label="GRN Number" value={details?.grn_no} fontMonospace>
                  {details?.grn ? (
                    <Link
                      href={`/inventory-management/manage-meterials-received/${details.grn}/`}
                      rel="noopener noreferrer"
                      target="_blank"
                      className="requisition-no-link text-primary fw-semibold cursor-pointer font-monospace fs-13 text-decoration-none"
                      title="Click to view Materials Received Details"
                    >
                      {details.grn_no}
                    </Link>
                  ) : (
                    <span className="text-dark fs-13 fw-semibold font-monospace">{details?.grn_no || '—'}</span>
                  )}
                </DetailsField>
                <DetailsField label="Supplier" value={details?.supplier_name} />
                <DetailsField label="Warehouse">
                  {details?.warehouse ? (
                    <Link
                      href={`/inventory-management/warehouse-management/${details.warehouse_id}?company=${details?.company_id || searchParams.get('company') || ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="d-flex flex-column fw-semibold cursor-pointer fs-13 text-dark text-decoration-none"
                      style={{ whiteSpace: 'normal' }}
                      title="Click to view Warehouse Details"
                    >
                      {details?.warehouse_name || ''}
                      <span className="font-monospace text-primary">{details?.warehouse_code ? `${details.warehouse_code}` : '—'}</span>
                    </Link>
                  ) : (
                    <span className="text-dark fs-13">{details?.warehouse_name || '—'}</span>
                  )}
                </DetailsField>
                <DetailsField label="Inspected By" value={`${details?.inspected_by_name ? `${details?.inspected_by ? ` ${details?.inspected_by}` : ''}` : '—'}`} />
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

                <Col xs={12}>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-end">
                    <SignatoryApprovalButton
                      signatory_details={details?.signatory_details ?? {}}
                      signatory_history={details?.signatory_history ?? {}}
                      objectId={details?.id}
                      modelName="qcinspection"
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
                canAuditView={can.auditView}
                canAuditViewModel={can.auditViewModel}
                status={details?.status}
                handleSubmitEdit={handleSubmitEdit}
                handleCancelEdit={handleCancelEdit}
              />
            </div>
          </Col>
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



      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default QcDetailsPage
