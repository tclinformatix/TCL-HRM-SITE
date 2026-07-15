'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Row, Col, Table, Card, CardBody } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import ApprovalSummary from '@/components/planning/ApprovalSummary'

import { ipcApi } from '../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import PostReceiptModal from '../../_features/billing/ipc/modals/PostReceiptModal'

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
              {/* Left Side (8 cols): Specs, GL Preview, Measurements */}
              <Col lg={8} xs={12}>
                <div className="d-flex flex-column gap-3">
                  <DetailsCard title="Certificate Values" isEditing={false}>
                    <DetailsField label="Gross Work Value" value={detail.gross_work_value != null ? formatAmount(detail.gross_work_value) : '—'} fontMonospace />
                    <DetailsField label="Escalation Value" value={detail.escalation_amount != null ? `+${formatAmount(detail.escalation_amount)}` : '—'} fontMonospace />
                    <DetailsField label="Retention Value" value={detail.retention_amount != null ? `−${formatAmount(detail.retention_amount)}` : '—'} fontMonospace />
                    <DetailsField label="Advance Recovery" value={detail.advance_recovery_amount != null ? `−${formatAmount(detail.advance_recovery_amount)}` : '—'} fontMonospace />
                    <DetailsField label="VAT Value" value={detail.vat_amount != null ? `+${formatAmount(detail.vat_amount)}` : '—'} fontMonospace />
                    <DetailsField label="Withholding Tax" value={detail.tax_amount != null ? `−${formatAmount(detail.tax_amount)}` : '—'} fontMonospace />
                    <DetailsField label="Net Certified Amount" value={detail.net_certified_amount != null ? formatAmount(detail.net_certified_amount) : '—'} fontMonospace className="fw-semibold text-primary" />
                    <DetailsField label="Previous Cum. Value" value={detail.previous_cum_value != null ? formatAmount(detail.previous_cum_value) : '—'} fontMonospace />
                  </DetailsCard>

                  {detail.status === 'draft' && (
                    <GLPreviewPanel
                      lines={ipcGlLines(detail)}
                      title="GL Preview — on certification"
                      note="Posts Dr AR / Cr Revenue when the signatory approves."
                    />
                  )}

                  <Card className="border">
                    <CardBody className="p-3">
                      <h6 className="fw-semibold mb-3 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:ruler-broken" className="text-primary fs-18" />
                        Billed Measurements
                      </h6>
                      {(detail.billing_measurements || []).length === 0 ? (
                        <span className="text-muted small">No billed measurements associated with this Certificate.</span>
                      ) : (
                        <Table responsive bordered hover className="align-middle mb-0">
                          <thead className="bg-light-subtle">
                            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                              <th>WM No</th>
                              <th>BOQ Line</th>
                              <th className="text-end">Billed Qty</th>
                              <th className="text-end">Billed Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            {detail.billing_measurements.map((b) => (
                              <tr key={b.id}>
                                <td className="font-monospace small">{b.measurement_no || '—'}</td>
                                <td className="small">{b.boq_code || '—'}</td>
                                <td className="text-end font-monospace">{b.billed_qty != null ? formatAmount(b.billed_qty) : '—'}</td>
                                <td className="text-end font-monospace">{b.billed_value != null ? formatAmount(b.billed_value) : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      )}
                    </CardBody>
                  </Card>
                </div>
              </Col>

              {/* Right Side (4 cols): Metadata & Approval workflow summary */}
              <Col lg={4} xs={12}>
                <div className="d-flex flex-column gap-3">
                  <DetailsCard title="Metadata" isEditing={false}>
                    <DetailsField label="IPC Date" value={detail.created_at ? formatDate(detail.created_at) : '—'} />
                    <DetailsField label="Billing Period" value={detail.period_from ? `${formatDate(detail.period_from)} to ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'} />
                    {detail.journal_doc_no && (
                      <DetailsField label="Journal Reference" value={detail.journal_doc_no} fontMonospace />
                    )}
                    {detail.receipt_no && (
                      <DetailsField label="Receipt Reference" value={`${detail.receipt_no} (${detail.receipt_status})`} fontMonospace />
                    )}
                  </DetailsCard>

                  <Card className="border">
                    <CardBody className="p-3">
                      <h6 className="fw-semibold mb-3">Approval Progress</h6>
                      <ApprovalSummary
                        modelName="InterimPaymentCertificate"
                        objectId={detail.id}
                        status={detail.status}
                        refreshKey={refreshKey}
                      />
                    </CardBody>
                  </Card>
                </div>
              </Col>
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
