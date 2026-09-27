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
import StatusBadge from '@/components/ui/StatusBadge'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

import { revenueRecognitionApi } from '../../utils/constructionApi'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount, formatMoney } from '@/utils/numberFormatter'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

const n = (v) => Number(v) || 0

const revRecGlLines = (r) => {
  const lines = []
  const periodCost = n(r.period_cost)
  if (periodCost) {
    lines.push({
      account: 'COGS',
      debit: periodCost,
      description: 'Cost relieved',
    })
    lines.push({
      account: 'WIP',
      credit: periodCost,
    })
  }
  const dUnbilled = n(r.d_unbilled ?? r.unbilled_amount)
  const dDeferred = n(r.d_deferred ?? r.deferred_amount)
  const adj = n(r.revenue_adjustment)
  if (dUnbilled) {
    lines.push({
      account: 'Unbilled Receivable',
      debit: dUnbilled,
    })
    lines.push({
      account: 'Revenue',
      credit: dUnbilled,
    })
  } else if (dDeferred) {
    lines.push({
      account: 'Revenue',
      debit: dDeferred,
    })
    lines.push({
      account: 'Deferred Revenue',
      credit: dDeferred,
    })
  } else if (adj) {
    lines.push(adj > 0 ? {
      account: 'Unbilled Receivable',
      debit: adj,
    } : {
      account: 'Revenue',
      debit: -adj,
    })
    lines.push(adj > 0 ? {
      account: 'Revenue',
      credit: adj,
    } : {
      account: 'Deferred Revenue',
      credit: -adj,
    })
  }
  return lines
}

export default function RevRecDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('construction-billing', [
    'view',
    'create',
    'update',
    'delete',
    'post',
    'audit-view',
    'audit-view-model',
  ])

  const {
    options,
  } = useDependencyDropdowns(revenueRecognitionApi.getUtils, {
    method: {
      apiKey: 'static',
      responseKey: 'method_choice',
      valueKey: 'id',
      labelKey: 'name',
    },
  }, {
    syncUrl: false,
  })

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
  const [showPostConfirm, setShowPostConfirm] = useState(false)
  const [showReverseConfirm, setShowReverseConfirm] = useState(false)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    method: 'cost_to_cost',
    as_of_date: '',
    period_label: '',
    percent_complete: '',
    estimated_cost: '',
  })

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const res = await revenueRecognitionApi.get(id)
      const data = res?.data || res
      setDetail(data)
      setFormData({
        method: data.method || 'cost_to_cost',
        as_of_date: data.as_of_date || '',
        period_label: data.period_label || '',
        percent_complete: data.percent_complete != null ? Number(data.percent_complete).toFixed(3) : '',
        estimated_cost: data.estimated_cost_snapshot != null ? Number(data.estimated_cost_snapshot).toFixed(3) : '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load revenue recognition run details.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])



  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        method: detail.method || 'cost_to_cost',
        as_of_date: detail.as_of_date || '',
        period_label: detail.period_label || '',
        percent_complete: detail.percent_complete != null ? Number(detail.percent_complete).toFixed(3) : '',
        estimated_cost: detail.estimated_cost_snapshot != null ? Number(detail.estimated_cost_snapshot).toFixed(3) : '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (['measured', 'manual'].includes(formData.method) && (formData.percent_complete === '' || formData.percent_complete == null)) {
      showToast('Percent Complete is required for the selected method.', 'warning')
      return
    }
    if (!formData.as_of_date) {
      showToast('As of date is required.', 'warning')
      return
    }
    setSubmitting(true)
    try {
      const body = {
        method: formData.method,
        as_of_date: formData.as_of_date,
        period_label: formData.period_label || '',
        percent_complete: ['measured', 'manual'].includes(formData.method) ? Number(formData.percent_complete) : null,
        estimated_cost: formData.estimated_cost ? Number(formData.estimated_cost) : null,
      }
      await revenueRecognitionApi.update(id, body)
      showToast('Revenue recognition run updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update run.', 'danger')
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

  const handlePost = async () => {
    setActing(true)
    try {
      await revenueRecognitionApi.post(id)
      showToast('Revenue recognition run posted successfully.', 'success')
      setShowPostConfirm(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to post run.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleReverse = async () => {
    setActing(true)
    try {
      await revenueRecognitionApi.reverse(id)
      showToast('Revenue recognition run reversed successfully.', 'success')
      setShowReverseConfirm(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to reverse run.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const customButtons = useMemo(() => {
    if (!detail) return null
    console.log(detail.status, detail.can_post)
    const buttons = []
    if (detail.status === 'draft' && can.post && detail.can_post === true) {
      buttons.push(
        <AppButton
          key="post"
          variant="soft-success"
          size="sm"
          icon="solar:upload-broken"
          loading={acting}
          onClick={() => setShowPostConfirm(true)}
        >
          Post
        </AppButton>
      )
    }
    if (detail.status === 'posted' && can.reverse && detail.can_reverse === true) {
      buttons.push(
        <AppButton
          key="reverse"
          variant="soft-warning"
          size="sm"
          icon="solar:undo-left-broken"
          loading={acting}
          onClick={() => setShowReverseConfirm(true)}
        >
          Reverse
        </AppButton>
      )
    }
    return buttons.length ? <div className="d-flex gap-1">{buttons}</div> : null
  }, [detail, can.post, can.reverse, acting])

  const editContent = (
    <Row className="gy-3 gx-3">
      <Col md={3}>
        <UniversalSearchableDropdown
          label="Method"
          options={options.method || []}
          value={formData.method}
          onChange={(e) => handleFormChange('method', e.target.value)}
          showIcon={false}
          isClearable={false}
        />
      </Col>
      <DetailsFormField label="As Of Date" required xl={3} lg={3} md={6}>
        <UniversalDatePicker
          type="date"
          value={formData.as_of_date ?? ''}
          onChange={(e) => handleFormChange('as_of_date', e.target.value)}
        />
      </DetailsFormField>
      <DetailsFormField label="Period Label" xl={3} lg={3} md={6}>
        <Form.Control
          type="text"
          placeholder="e.g. Jul-2026"
          value={formData.period_label}
          onChange={(e) => handleFormChange('period_label', e.target.value)}
        />
      </DetailsFormField>
      {['measured', 'manual'].includes(formData.method) && (
        <DetailsFormField label="Percent Complete (%)" xl={3} lg={3} md={6}>
          <Form.Control
            type="number"
            step="0.001"
            min="0"
            max="100"
            placeholder="0.000"
            value={formData.percent_complete}
            onChange={(e) => handleFormChange('percent_complete', e.target.value)}
          />
        </DetailsFormField>
      )}
      <DetailsFormField label="Estimated Cost Override" xl={3} lg={3} md={6}>
        <Form.Control
          type="number"
          step="0.001"
          placeholder="0.000"
          value={formData.estimated_cost}
          onChange={(e) => handleFormChange('estimated_cost', e.target.value)}
        />
      </DetailsFormField>
    </Row>
  )

  const previewGlLines = useMemo(() => {
    if (!detail) return []
    return revRecGlLines(detail)
  }, [detail])

  return (
    <PageAccessGuard featureName='construction-billing' requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading || acting}
        subName="Planning & Forecasting"
        title="POC Revenue Details"
        message={permissionsLoading ? 'Checking Permissions...' : acting ? 'Processing action...' : 'Loading run details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={revenueRecognitionApi}
              modelName="RevenueRecognitionRun"
              title={detail ? `Revenue Recognition Details — ${detail.run_no}` : 'Revenue Recognition Details'}
              subTitle={
                <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.contract_no && (
                    <span className="text-muted font-monospace">{detail.contract_no}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=billing&sub_tab=revrec${detail?.company ? `&company_id=${detail.company}` : ''}`}
              onDelete={() => revenueRecognitionApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=billing&sub_tab=revrec${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => revenueRecognitionApi.getHistory(id)}
              canUpdate={can.update && ['draft'].includes(detail.status)}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              submitting={submitting}
              canDelete={can.delete && ['draft'].includes(detail.status)}
              enableWorkflow={false}
              canSubmit={can.post}
              actions={['edit', 'delete', 'history']}
              extraActions={customButtons}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Run Specifications"
                  isEditing={isEditing}
                  editContent={editContent}
                >
                  <DetailsField label="Contract Value (Snapshot)" value={detail.contract_value_snapshot != null ? formatMoney(detail.contract_value_snapshot) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Estimated Cost (EAC Snapshot)" value={detail.estimated_cost_snapshot != null ? formatMoney(detail.estimated_cost_snapshot) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Cost Incurred to Date" value={detail.cost_incurred_to_date != null ? formatMoney(detail.cost_incurred_to_date) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Percent Complete" value={detail.percent_complete != null ? `${Number(detail.percent_complete).toFixed(3)}%` : '—'} fontMonospace xl={3} lg={3} md={6} />

                  <DetailsField label="Recognised Revenue to Date" value={detail.recognised_revenue_to_date != null ? formatAmount(detail.recognised_revenue_to_date) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Recognised Cost to Date" value={detail.recognised_cost_to_date != null ? formatAmount(detail.recognised_cost_to_date) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Billed to Date" value={detail.billed_to_date != null ? formatAmount(detail.billed_to_date) : '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="As Of Date" value={detail.as_of_date ? formatDate(detail.as_of_date) : '—'} xl={3} lg={3} md={6} />

                  <DetailsField label="Period Revenue" value={detail.period_revenue != null ? formatMoney(detail.period_revenue) : '—'} fontMonospace className="fw-semibold text-primary" xl={3} lg={3} md={6} />
                  <DetailsField label="Period Cost" value={detail.period_cost != null ? formatMoney(detail.period_cost) : '—'} fontMonospace className="fw-semibold text-secondary" xl={3} lg={3} md={6} />
                  <DetailsField label="Unbilled Amount" value={detail.unbilled_amount != null ? formatMoney(detail.unbilled_amount) : '—'} fontMonospace className="fw-semibold text-success" xl={3} lg={3} md={6} />
                  <DetailsField label="Deferred Amount" value={detail.deferred_amount != null ? formatMoney(detail.deferred_amount) : '—'} fontMonospace className="fw-semibold text-danger" xl={3} lg={3} md={6} />

                  <DetailsField label="Method" value={detail.method_display || detail.method || '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Period Label" value={detail.period_label || '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Journal Reference" value={detail.journal_doc_no || '—'} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="WIP Relief Document" value={detail.wip_relief_no || '—'} fontMonospace xl={3} lg={3} md={6} />
                </DetailsCard>
              </Col>

              {detail.status === 'draft' && (
                <Col xs={12}>
                  <GLPreviewPanel
                    lines={previewGlLines}
                    title="GL Preview — on post"
                    note="Relieves cost to COGS and books the earned−billed difference."
                  />
                </Col>
              )}
            </Row>
          </>
        )}
      </ModuleStateGuard>

      <ActionConfirmModal
        show={showPostConfirm}
        onHide={() => setShowPostConfirm(false)}
        onConfirm={handlePost}
        actionName="Post"
        variant="success"
        message="Are you sure you want to post this revenue recognition run to GL?"
        itemName={detail?.run_no}
        submitting={acting}
      />

      <ActionConfirmModal
        show={showReverseConfirm}
        onHide={() => setShowReverseConfirm(false)}
        onConfirm={handleReverse}
        actionName="Reverse"
        variant="warning"
        message="Are you sure you want to reverse this revenue recognition run and its journal entry?"
        itemName={detail?.run_no}
        submitting={acting}
      />
    </PageAccessGuard>
  )
}
