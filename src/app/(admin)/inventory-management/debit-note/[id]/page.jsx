'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Badge } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import NotFound from '@/app/not-found'
import ErrorPage from '@/app/error'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { debitNoteApi } from '../../qc-inspection/utils/debitNoteApi'
import DetailsPageHeader from '@/components/DetailsPageHeader'
import { showToast } from '@/utils/toast'
import DetailsCard, { DetailsField } from '@/components/DetailsCard'
import DebitNoteLineItemsTable from '../components/DebitNoteLineItemsTable'
import AppButton from '@/components/AppButton'
import { Spinner } from 'react-bootstrap'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const DebitNoteDetailsPage = () => {
  const [apiError, setApiError] = useState(null)
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const debitNoteId = params?.id
  const [submitting, setSubmitting] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'debit-note': ['view', 'update', 'delete', 'audit-view', 'submit'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('debit-note', 'view'),
      update: hasPermission('debit-note', 'update'),
      delete: hasPermission('debit-note', 'delete'),
      auditView: hasPermission('debit-note', 'audit-view'),
      submit: hasPermission('debit-note', 'submit'),
    }),
    [hasPermission]
  )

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

  const handleSubmitApproval = () => {
    setShowSubmitConfirm(true)
  }

  const handleConfirmSubmitApproval = async () => {
    setShowSubmitConfirm(false)
    setSubmitting(true)
    try {
      await debitNoteApi.submitApproval(debitNoteId)
      showToast('Debit Note submitted for approval successfully.', 'success')
      await loadDetails()
    } catch (err) {
      showToast(err.message || 'Failed to submit approval.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const formatAmount = useCallback((val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }, [])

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
        title="Debit Note Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="debit-note" requiredAction="view">
      <PageTitle title="Debit Note Details" />

      <DetailsPageHeader
        title={details?.debit_note_no || 'Debit Note Details'}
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
        historyFetchData={() => debitNoteApi.getHistory(debitNoteId)}
        historyModelName={`Debit Note: ${details?.debit_note_no || ''}`}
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
              <DetailsField label="Gross Amount" value={formatAmount(details?.gross_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Tax Amount" value={formatAmount(details?.tax_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Total Amount" value={formatAmount(details?.total_amount)} xl={3} lg={4} sm={6} />
              <DetailsField label="Total Amount (Base)" value={formatAmount(details?.total_amount_base)} xl={3} lg={4} sm={6} />
              <DetailsField label="Exchange Rate" value={details?.exchange_rate} xl={3} lg={4} sm={6} fontMonospace />
              <DetailsField label="Journal Doc No" value={details?.journal_doc_no || '—'} xl={3} lg={4} sm={6} fontMonospace />
              <DetailsField label="Remarks" xl={12} lg={12} sm={12}>
                <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details?.remarks || '—'}</span>
              </DetailsField>
              {details?.rejection_reason && (
                <DetailsField label="Rejection Reason" xl={12} lg={12} sm={12}>
                  <span className="text-dark fs-13" style={{ whiteSpace: 'pre-wrap' }}>{details.rejection_reason}</span>
                </DetailsField>
              )}
            </DetailsCard>

            <DebitNoteLineItemsTable lineItems={details?.line_items || []} />
          </div>
        </Col>

        {showSignatoryCard && (
          <Col xs={12}>
            <SignatoryCard
              signatory_details={details.signatory_details ?? {}}
              signatory_history={details.signatory_history ?? {}}
              objectId={details.id}
              modelName="debitnote"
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
        show={showSubmitConfirm}
        onHide={() => setShowSubmitConfirm(false)}
        onConfirm={handleConfirmSubmitApproval}
        actionName="Submit"
        variant="success"
        message="Are you sure you want to submit this Debit Note for approval?"
        submitting={submitting}
      />

    </PageAccessGuard>
  )
}

export default DebitNoteDetailsPage
