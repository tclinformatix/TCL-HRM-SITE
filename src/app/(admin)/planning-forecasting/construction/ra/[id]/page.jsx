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
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import StatusBadge from '@/components/ui/StatusBadge'

import { raBillApi } from '../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatMoney } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import PayRaModal from '../../_features/billing/ra/modals/PayRaModal'

const n = (v) => Number(v) || 0

const raGlLines = (ra) => [
  {
    account: 'WIP (Work in Progress)',
    debit: n(ra.gross_work_value) + n(ra.escalation_amount),
    description: 'Gross + escalation',
  },
  n(ra.vat_amount) ? {
    account: 'VAT Input',
    debit: n(ra.vat_amount),
  } : null,
  {
    account: 'Accounts Payable',
    credit: n(ra.net_payable_amount),
    description: 'Net payable',
  },
  n(ra.retention_amount) ? {
    account: 'Retention Payable',
    credit: n(ra.retention_amount),
  } : null,
  n(ra.advance_recovery_amount) ? {
    account: 'Advance Recovery',
    credit: n(ra.advance_recovery_amount),
  } : null,
  n(ra.material_recovery_amount) ? {
    account: 'Material Recovery',
    credit: n(ra.material_recovery_amount),
  } : null,
  n(ra.ait_amount) ? {
    account: 'AIT Payable',
    credit: n(ra.ait_amount),
  } : null,
].filter(Boolean)

export default function RaDetailPage() {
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
    gross_work_value: '',
    escalation_amount: '',
    material_recovery_amount: '',
    ait_amount: '',
    vat_amount: '',
  })

  const payModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const res = await raBillApi.get(id)
      const data = res?.data || res
      setDetail(data)
      setFormData({
        period_from: data.period_from || '',
        period_to: data.period_to || '',
        gross_work_value: data.gross_work_value != null ? Number(data.gross_work_value).toFixed(3) : '',
        escalation_amount: data.escalation_amount != null ? Number(data.escalation_amount).toFixed(3) : '',
        material_recovery_amount: data.material_recovery_amount != null ? Number(data.material_recovery_amount).toFixed(3) : '',
        ait_amount: data.ait_amount != null ? Number(data.ait_amount).toFixed(3) : '',
        vat_amount: data.vat_amount != null ? Number(data.vat_amount).toFixed(3) : '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load Subcontractor RA details.', 'danger')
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
        gross_work_value: detail.gross_work_value != null ? Number(detail.gross_work_value).toFixed(3) : '',
        escalation_amount: detail.escalation_amount != null ? Number(detail.escalation_amount).toFixed(3) : '',
        material_recovery_amount: detail.material_recovery_amount != null ? Number(detail.material_recovery_amount).toFixed(3) : '',
        ait_amount: detail.ait_amount != null ? Number(detail.ait_amount).toFixed(3) : '',
        vat_amount: detail.vat_amount != null ? Number(detail.vat_amount).toFixed(3) : '',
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
        package: detail.package || null,
        work_order: detail.work_order || null,
        subcontractor: detail.subcontractor || null,
        period_from: formData.period_from || null,
        period_to: formData.period_to || null,
        gross_work_value: Number(formData.gross_work_value),
        escalation_amount: formData.escalation_amount ? Number(formData.escalation_amount) : 0,
        material_recovery_amount: formData.material_recovery_amount ? Number(formData.material_recovery_amount) : 0,
        ait_amount: formData.ait_amount ? Number(formData.ait_amount) : 0,
        vat_amount: formData.vat_amount ? Number(formData.vat_amount) : 0,
      }
      await raBillApi.update(id, body)
      showToast('RA bill updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update RA bill.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleFormChange = (key, value) => {
    setFormData((f) => ({
      ...f,
      [key]: value
    }))
  }

  const customButtons = useMemo(() => {
    if (!detail) return null
    if (detail.status === 'posted_to_ap' && !detail.payment && can.post) {
      return (
        <AppButton
          variant="soft-success"
          size="sm"
          icon="solar:hand-money-broken"
          onClick={payModal.show}
        >
          Pay
        </AppButton>
      )
    }
    return null
  }, [detail, can.post, payModal])

  const editContent = (
    <Row className="gy-3 gx-3">
      <DetailsFormField label="Gross Work Value" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.gross_work_value}
          onChange={(e) => handleFormChange('gross_work_value', e.target.value)}
        />
      </DetailsFormField>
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
      <DetailsFormField label="Material Recovery" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.material_recovery_amount}
          onChange={(e) => handleFormChange('material_recovery_amount', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="AIT (Withholding Tax)" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.ait_amount}
          onChange={(e) => handleFormChange('ait_amount', e.target.value)}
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
    </Row>
  )

  return (
    <PageAccessGuard featureName='construction-billing' requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Subcontractor RA Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading RA bill details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={raBillApi}
              modelName="SubcontractorRABill"
              title={detail ? `RA Details — ${detail.ra_no}` : 'RA Details'}
              subTitle={
                <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.package_no && (
                    <span className="text-muted font-monospace">{detail.package_no}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=billing${detail?.company ? `&company_id=${detail.company}` : ''}`}
              onDelete={() => raBillApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=billing${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => raBillApi.getHistory(id)}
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
              {/* Full Width RA Specifications */}
              <Col xs={12}>
                <DetailsCard
                  title="RA Specifications"
                  isEditing={isEditing}
                  editContent={editContent}
                >
                  <DetailsField label="Gross Work Value" value={detail.gross_work_value != null ? formatMoney(detail.gross_work_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Escalation Value" value={detail.escalation_amount != null ? `+${formatMoney(detail.escalation_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Material Recovery" value={detail.material_recovery_amount != null ? `−${formatMoney(detail.material_recovery_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Retention Value" value={detail.retention_amount != null ? `−${formatMoney(detail.retention_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Advance Recovery" value={detail.advance_recovery_amount != null ? `−${formatMoney(detail.advance_recovery_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="VAT Value" value={detail.vat_amount != null ? `+${formatMoney(detail.vat_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="AIT Value" value={detail.ait_amount != null ? `−${formatMoney(detail.ait_amount)}` : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Net Payable Amount" value={detail.net_payable_amount != null ? formatMoney(detail.net_payable_amount) : '—'} fontMonospace className="fw-semibold text-primary" xl={3} lg={3} md={6} />
                  <DetailsField label="Previous Cum. Value" value={detail.previous_cum_value != null ? formatMoney(detail.previous_cum_value) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="RA Date" value={detail.created_at ? formatDate(detail.created_at) : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Billing Period" value={detail.period_from ? `${formatDate(detail.period_from)} to ${detail.period_to ? formatDate(detail.period_to) : '—'}` : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Journal Reference" value={detail.journal_doc_no || detail.ap_payable_ref || '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Payment Reference" value={detail.payment_no || detail.payment_ref || '—'} fontMonospace xl={3} lg={3} md={6} />

                  <Col xs={12}>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-end">
                      <SignatoryApprovalButton
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="SubcontractorRABill"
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
                    lines={raGlLines(detail)}
                    title="GL Preview — on certification"
                    note="Posts Dr WIP / Cr AP when the signatory approves."
                  />
                </Col>
              )}

            </Row>

            <PayRaModal
              show={payModal.open}
              onHide={payModal.hide}
              companyId={detail.company}
              ra={detail}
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
