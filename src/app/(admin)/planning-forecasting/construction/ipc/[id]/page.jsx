'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import AppButton from '@/components/ui/AppButton'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import SmartTableSection from '@/components/table/SmartTableSection'
import SignatoryCard from '@/components/signatory/SignatoryCard'

import { ipcApi } from '../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import PostReceiptModal from '../../_features/billing/ipc/modals/PostReceiptModal'
import useIpcMeasurementsTableConfig from '../../_features/billing/ipc/hooks/useIpcMeasurementsTableConfig'

const n = (v) => Number(v) || 0

const ipcGlLines = (ipc) => [
  {
    account: 'Accounts Receivable',
    debit: n(ipc.net_certified_amount),
    description: 'Net certified',
  },
  n(ipc.retention_amount) ? {
    account: 'Retention Receivable',
    debit: n(ipc.retention_amount),
  } : null,
  n(ipc.advance_recovery_amount) ? {
    account: 'Advance Recovery',
    debit: n(ipc.advance_recovery_amount),
  } : null,
  n(ipc.tax_amount) ? {
    account: 'Withholding Tax (AIT) Receivable',
    debit: n(ipc.tax_amount),
  } : null,
  {
    account: 'Contract Revenue',
    credit: n(ipc.gross_work_value) + n(ipc.escalation_amount),
    description: 'Gross + escalation',
  },
  n(ipc.vat_amount) ? {
    account: 'VAT Output',
    credit: n(ipc.vat_amount),
  } : null,
].filter(Boolean)

export default function IpcDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('billing-ipc', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'post',
    'audit-view',
    'audit-view-model',
  ])

  const { columns: measurementColumns } = useIpcMeasurementsTableConfig()

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const receiptModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const res = await ipcApi.get(id)
      setDetail(res?.data || res)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load IPC details.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  const handleBack = () => {
    router.push(`/planning-forecasting/construction?tab=billing${detail?.company ? `&company_id=${detail.company}` : ''}`)
  }

  const customButtons = useMemo(() => {
    if (!detail) return null
    if (['certified', 'invoiced'].includes(detail.status) && !detail.client_receipt && can.post) {
      return (
        <AppButton
          variant="soft-success"
          size="sm"
          icon="solar:hand-money-broken"
          onClick={receiptModal.show}
        >
          Post Receipt
        </AppButton>
      )
    }
    return null
  }, [detail, can.post, receiptModal])

  return (
    <PageAccessGuard featureName="billing-ipc" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="IPC Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading IPC details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={ipcApi}
              modelName="Interim Payment Certificate"
              title={detail ? `IPC Details — ${detail.ipc_no}` : 'IPC Details'}
              subTitle={
                detail?.contract_no ? (
                  <span className="text-muted font-monospace">{detail.contract_no}</span>
                ) : (
                  ''
                )
              }
              onBack={handleBack}
              onDelete={() => ipcApi.remove(id)}
              onDeleteSuccess={handleBack}
              historyFetchData={() => ipcApi.getHistory(id)}
              canUpdate={false}
              canDelete={can.delete && detail.status === 'draft'}
              enableWorkflow={true}
              onWorkflowSuccess={() => {
                loadDetail()
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'delete', 'history']}
              extraActions={customButtons}
            />

            <Row className="gy-3 gx-3">
              {/* Full Width IPC Specifications */}
              <Col xs={12}>
                <DetailsCard title="IPC Specifications" isEditing={false}>
                  <DetailsField label="Gross Work Value" value={detail.gross_work_value != null ? formatAmount(detail.gross_work_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Escalation Value" value={detail.escalation_amount != null ? `+${formatAmount(detail.escalation_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Retention Value" value={detail.retention_amount != null ? `−${formatAmount(detail.retention_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Advance Recovery" value={detail.advance_recovery_amount != null ? `−${formatAmount(detail.advance_recovery_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="VAT Value" value={detail.vat_amount != null ? `+${formatAmount(detail.vat_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Withholding Tax" value={detail.tax_amount != null ? `−${formatAmount(detail.tax_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Net Certified Amount" value={detail.net_certified_amount != null ? formatAmount(detail.net_certified_amount) : '—'} fontMonospace className="fw-semibold text-primary" xl={3} lg={3} md={6} />
                  <DetailsField label="Previous Cum. Value" value={detail.previous_cum_value != null ? formatAmount(detail.previous_cum_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="IPC Date" value={detail.created_at ? formatDate(detail.created_at) : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Billing Period" value={detail.period_from ? `${formatDate(detail.period_from)} to ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Journal Reference" value={detail.journal_doc_no || '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Receipt Reference" value={detail.receipt_no ? `${detail.receipt_no} (${detail.receipt_status})` : '—'} fontMonospace xl={3} lg={3} md={6} />
                </DetailsCard>
              </Col>

              {/* GL Preview (only in draft) */}
              {detail.status === 'draft' && (
                <Col xs={12}>
                  <GLPreviewPanel
                    lines={ipcGlLines(detail)}
                    title="GL Preview — on certification"
                    note="Posts Dr AR / Cr Revenue when the signatory approves."
                  />
                </Col>
              )}

              {/* Billed Measurements (full-width table) */}
              <Col xs={12}>
                <SmartTableSection
                  title="Billed Measurements"
                  titleIcon="solar:ruler-broken"
                  company={detail.company || 'default'}
                  data={detail.billing_measurements || []}
                  columns={measurementColumns}
                  showSerial={true}
                  pagination={{
                    currentPage: 1,
                    totalPage: 1,
                    totalRecords: detail.billing_measurements?.length || 0,
                  }}
                  onPageSizeChange={() => {}}
                  onPageChange={() => {}}
                  emptyText="No billed measurements associated with this Certificate."
                />
              </Col>

              {/* Signatory Approval panel */}
              {detail.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
                <Col xs={12}>
                  <SignatoryCard
                    signatory_details={detail.signatory_details}
                    signatory_history={detail.signatory_history}
                    objectId={detail.id}
                    modelName="InterimPaymentCertificate"
                    status={detail.status}
                    uiPermissions={can}
                    onActionSuccess={() => {
                      loadDetail()
                      setRefreshKey((k) => k + 1)
                    }}
                  />
                </Col>
              )}
            </Row>

            <PostReceiptModal
              show={receiptModal.open}
              onHide={receiptModal.hide}
              companyId={detail.company}
              ipc={detail}
              onSaved={() => {
                loadDetail()
                setRefreshKey((k) => k + 1)
              }}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
