'use client'
import UniversalDatePicker from '@/components/form/UniversalDatePicker'


import { useCallback, useEffect, useState, useMemo } from 'react'
import { Row, Col, Form } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import AppButton from '@/components/ui/AppButton'
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import SmartTableSection from '@/components/table/SmartTableSection'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import StatusBadge from '@/components/ui/StatusBadge'

import { ipcApi } from '../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatMoney } from '@/utils/numberFormatter'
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

  const { loading: permissionsLoading, can } = useModulePermissions('construction-billing', [
    'view',
    'create',
    'update',
    'delete',
    'certify',
    'post',
    'audit-view',
    'audit-view-model',
  ])

  const { columns: measurementColumns } = useIpcMeasurementsTableConfig()

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    period_from: '',
    period_to: '',
    escalation_amount: '',
    vat_amount: '',
    tax_amount: '',
  })

  const receiptModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const res = await ipcApi.get(id)
      const data = res?.data || res
      setDetail(data)
      setFormData({
        period_from: data.period_from || '',
        period_to: data.period_to || '',
        escalation_amount: data.escalation_amount != null ? Number(data.escalation_amount).toFixed(3) : '',
        vat_amount: data.vat_amount != null ? Number(data.vat_amount).toFixed(3) : '',
        tax_amount: data.tax_amount != null ? Number(data.tax_amount).toFixed(3) : '',
      })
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



  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        period_from: detail.period_from || '',
        period_to: detail.period_to || '',
        escalation_amount: detail.escalation_amount != null ? Number(detail.escalation_amount).toFixed(3) : '',
        vat_amount: detail.vat_amount != null ? Number(detail.vat_amount).toFixed(3) : '',
        tax_amount: detail.tax_amount != null ? Number(detail.tax_amount).toFixed(3) : '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    setSubmitting(true)
    try {
      const body = {
        measurements: detail.billing_measurements?.map((m) => m.work_measurement || m.id) || [],
        period_from: formData.period_from || null,
        period_to: formData.period_to || null,
        escalation_amount: formData.escalation_amount ? Number(formData.escalation_amount) : 0,
        vat_amount: formData.vat_amount ? Number(formData.vat_amount) : 0,
        tax_amount: formData.tax_amount ? Number(formData.tax_amount) : 0,
      }
      await ipcApi.update(id, body)
      showToast('IPC updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update IPC.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleFormChange = (key, value) => {
    setFormData((f) => {
      const res = {
        ...f,
        [key]: value
      }
      return res
    })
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

  const editContent = (
    <Row className="gy-3 gx-3">
      <DetailsFormField label="Period From" xl={3} lg={3} md={6}>
        <UniversalDatePicker
          type="date"
          value={formData.period_from}
          onChange={(e) => handleFormChange('period_from', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="Period To" xl={3} lg={3} md={6}>
        <UniversalDatePicker
          type="date"
          value={formData.period_to}
          onChange={(e) => handleFormChange('period_to', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="Escalation Value" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.escalation_amount}
          onChange={(e) => handleFormChange('escalation_amount', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="VAT Value" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.vat_amount}
          onChange={(e) => handleFormChange('vat_amount', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="Withholding Tax" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.tax_amount}
          onChange={(e) => handleFormChange('tax_amount', e.target.value)}
        />
      </DetailsFormField>
    </Row>
  )

  return (
    <PageAccessGuard featureName='construction-billing' requiredAction="view">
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
                <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.contract_no && (
                    <span className="text-muted font-monospace">{detail.contract_no}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=billing${detail?.company ? `&company_id=${detail.company}` : ''}`}
              onDelete={() => ipcApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=billing${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => ipcApi.getHistory(id)}
              canUpdate={can.update && ['draft', 'rejected'].includes(detail.status)}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              submitting={submitting}
              canDelete={can.delete && ['draft', 'rejected'].includes(detail.status)}
              enableWorkflow={true}
              canSubmit={can.certify}
              onWorkflowSuccess={() => {
                loadDetail()
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
              extraActions={customButtons}
            />

            <Row className="gy-3 gx-3">
              {/* Full Width IPC Specifications */}
              <Col xs={12}>
                <DetailsCard
                  title="IPC Specifications"
                  isEditing={isEditing}
                  editContent={editContent}
                >
                  <DetailsField label="Gross Work Value" value={detail.gross_work_value != null ? formatMoney(detail.gross_work_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Escalation Value" value={detail.escalation_amount != null ? `+${formatMoney(detail.escalation_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Retention Value" value={detail.retention_amount != null ? `−${formatMoney(detail.retention_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Advance Recovery" value={detail.advance_recovery_amount != null ? `−${formatMoney(detail.advance_recovery_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="VAT Value" value={detail.vat_amount != null ? `+${formatMoney(detail.vat_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Withholding Tax" value={detail.tax_amount != null ? `−${formatMoney(detail.tax_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Net Certified Amount" value={detail.net_certified_amount != null ? formatMoney(detail.net_certified_amount) : '—'} fontMonospace className="fw-semibold text-primary" xl={3} lg={3} md={6} />
                  <DetailsField label="Previous Cum. Value" value={detail.previous_cum_value != null ? formatMoney(detail.previous_cum_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="IPC Date" value={detail.created_at ? formatDate(detail.created_at) : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Billing Period" value={detail.period_from ? `${formatDate(detail.period_from)} to ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Journal Reference" value={detail.journal_doc_no || '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Receipt Reference" value={detail.receipt_no ? `${detail.receipt_no} (${detail.receipt_status})` : '—'} fontMonospace xl={3} lg={3} md={6} />

                  <Col xs={12}>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-end">
                      <SignatoryApprovalButton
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
                    </div>
                  </Col>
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
