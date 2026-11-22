'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import useModulePermissions from '@/hooks/useModulePermissions'
import { debitNoteApi } from '../../qc-inspection/utils/debitNoteApi'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import { showToast } from '@/utils/toast'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import DebitNoteLineItemsTable from '../components/DebitNoteLineItemsTable'
import VoucherLink from '@/components/ui/VoucherLink'
import IntercompanyLinkField from '@/components/sales/IntercompanyLinkField'

const DebitNoteDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const debitNoteId = params?.id

  const { loading: permissionsLoading, can } = useModulePermissions('debit-note', [
    'view', 'update', 'delete', 'audit-view', 'audit-view-model', 'submit'
  ])

  const [details, setDetails] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)

  const loadDetails = useCallback(async () => {
    if (!debitNoteId) return
    setPageLoading(true)
    try {
      const response = await debitNoteApi.getDetails(debitNoteId)
      const data = response?.data || response
      setDetails(data)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load Debit Note details.', 'danger')
      }
    } finally {
      setPageLoading(false)
    }
  }, [debitNoteId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleBack = () => {
    const defaultCompany = searchParams.get('company_id') || details?.company_id || details?.company || ''
    router.push(`/inventory-management/qc-inspection?tab=debit-note&company=${defaultCompany}`)
  }



  const formatAmount = useCallback((val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }, [])

  const statusLabel = details?.status_display || details?.status

  return (
    <PageAccessGuard featureName="debit-note" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || pageLoading}
        subName="Inventory Management"
        title="Debit Note Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Debit Note Details" />

      <DetailsPageHeader
        record={details}
        can={can}
        api={debitNoteApi}
        modelName="Debit Note"
        subTitle={details?.grn_no ? `GRN: ${details.grn_no}` : ''}
        onBack={handleBack}
        onWorkflowSuccess={loadDetails}
      />

      <Row className="g-3">
        <Col xs={12}>
          <div className="d-flex flex-column gap-3">
            <DetailsCard title="Debit Note Overview" isEditing={false}>
              <DetailsField label="Debit Note No" value={details?.debit_note_no} fontMonospace xl={3} lg={4} sm={6} />
              <DetailsField label="Status" xl={3} lg={4} sm={6}>
                <Badge bg={
                  details?.status === 'APPROVED' ? 'success' :
                    details?.status === 'PENDING_APPROVAL' ? 'warning' :
                      details?.status === 'REJECTED' ? 'danger' : 'secondary'
                } className="fw-semibold">
                  {statusLabel}
                </Badge>
              </DetailsField>
              <DetailsField label="Reason Type" value={details?.reason_type_display || details?.reason_type} xl={3} lg={4} sm={6} />
              <DetailsField label="GRN No" value={details?.grn_no} fontMonospace xl={3} lg={4} sm={6} />
              <DetailsField label="QC No" value={details?.qc_no} fontMonospace xl={3} lg={4} sm={6} />
              <DetailsField label="Supplier" value={details?.supplier_name} xl={3} lg={4} sm={6} />
              <IntercompanyLinkField summary={details?.intercompany} xl={6} lg={8} />
              <DetailsField label="Gross Amount" value={formatAmount(details?.gross_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Tax Amount" value={formatAmount(details?.tax_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Total Amount" value={formatAmount(details?.total_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Total Amount (Base)" value={formatAmount(details?.total_amount_base)} xl={3} lg={4} sm={6} />
              <DetailsField label="Exchange Rate" value={details?.exchange_rate} xl={3} lg={4} sm={6} fontMonospace />
              <DetailsField label="Accounting Voucher" xl={3} lg={4} sm={6}>
                <VoucherLink
                  entryId={details?.journal_entry}
                  docNo={details?.journal_doc_no}
                  status={details?.journal_entry_status}
                  company={details?.company}
                />
              </DetailsField>
              <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
              </DetailsField>
              {details?.rejection_reason && (
                <DetailsField label="Rejection Reason" xl={12} lg={12} sm={12}>
                  <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details.rejection_reason}</span>
                </DetailsField>
              )}

              <Col xs={12}>
                <hr className="my-2" />
                <div className="d-flex justify-content-end">
                  <SignatoryApprovalButton
                    signatory_details={details?.signatory_details ?? {}}
                    signatory_history={details?.signatory_history ?? {}}
                    objectId={details?.id}
                    modelName="debitnote"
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

            <DebitNoteLineItemsTable
              lineItems={details?.line_items || []}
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

export default DebitNoteDetailsPage
