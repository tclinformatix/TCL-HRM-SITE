'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatCeil3Decimals, ceilTo3Decimals } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import { riskResponseApi } from '../../../../_features/risk/utils/riskApi'

export default function RiskResponseDetailPage() {
  const params = useParams()
  const router = useRouter()

  const projectCode = decodeURIComponent(params.code)
  const riskId = params.id
  const responseId = params.responseId

  const { loading: permissionsLoading, can } = useModulePermissions('risk-management', [
    'view',
    'create',
    'update',
    'delete',
    'approve',
    'audit-view',
  ])

  // Fetch response utilities / dropdowns
  const {
    initLoading: utilsLoading,
    response_kinds = {},
    effectiveness = {},
    status: responseStatuses = {},
    employee = [],
  } = useModuleUtils(
    riskResponseApi.utils,
    {
      response_kinds: { default: {}, deps: [projectCode] },
      effectiveness: { default: {}, deps: [projectCode] },
      status: { default: {}, deps: [projectCode] },
      employee: { default: [], deps: [projectCode] },
    },
    { skipMount: true }
  )

  const kindOptions = useOpt(response_kinds)
  const effectivenessOptions = useOpt(effectiveness)
  const statusOptions = useOpt(responseStatuses)
  const employeeOptions = useOpt(employee, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    response_kind: 'mitigation',
    action_description: '',
    owner: '',
    due_date: '',
    status: 'planned',
    cost_estimate: '',
    effectiveness: 'medium',
    trigger_condition: '',
  })

  const loadDetail = useCallback(async () => {
    if (!responseId) return
    setDetailLoading(true)
    try {
      const data = await riskResponseApi.get(responseId)
      const d = data?.data || data
      setDetail(d)
      setFormData({
        response_kind: d.response_kind || 'mitigation',
        action_description: d.action_description || '',
        owner: d.owner || '',
        due_date: d.due_date || '',
        status: d.status || 'planned',
        cost_estimate: d.cost_estimate ?? '',
        effectiveness: d.effectiveness || 'medium',
        trigger_condition: d.trigger_condition || '',
      })
    } catch (err) {
      showToast(err.message || 'Failed to load response details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [responseId])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const setFormVal = (k, v) => setFormData((f) => ({ ...f, [k]: v }))

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}/risks/${riskId}`)
  }

  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        response_kind: detail.response_kind || 'mitigation',
        action_description: detail.action_description || '',
        owner: detail.owner || '',
        due_date: detail.due_date || '',
        status: detail.status || 'planned',
        cost_estimate: detail.cost_estimate ?? '',
        effectiveness: detail.effectiveness || 'medium',
        trigger_condition: detail.trigger_condition || '',
      })
    }
    setIsEditing(false)
  }

  const handleSave = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()

    if (!formData.action_description?.trim()) {
      return showToast('Action description is required.', 'danger')
    }

    const isContingencyOrFallback = ['contingency', 'fallback'].includes(formData.response_kind)
    if (isContingencyOrFallback && !formData.trigger_condition?.trim()) {
      return showToast('Trigger condition is required for contingency/fallback responses.', 'danger')
    }

    if (formData.cost_estimate === '' || formData.cost_estimate == null || isNaN(Number(formData.cost_estimate))) {
      return showToast('Cost estimate is required.', 'danger')
    }

    setSubmitting(true)
    try {
      const payload = {
        risk: riskId,
        response_kind: formData.response_kind,
        action_description: formData.action_description.trim(),
        owner: formData.owner || null,
        due_date: formData.due_date || null,
        status: formData.status,
        cost_estimate: ceilTo3Decimals(formData.cost_estimate),
        effectiveness: formData.effectiveness,
        trigger_condition: isContingencyOrFallback ? formData.trigger_condition.trim() : null,
      }
      await riskResponseApi.update(responseId, payload)
      showToast('Response updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update response.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSuccess = () => {
    router.push(`/planning-forecasting/projects/${projectCode}/risks/${riskId}`)
  }

  const getOwnerLabel = useCallback((ownerId) => {
    if (!ownerId) return '—'
    const emp = (employee || []).find((e) => String(e.employee_id) === String(ownerId))
    return emp ? `${emp.employee_full_name} (${emp.employee_id})` : ownerId
  }, [employee])

  const ownerLabel = useMemo(() => {
    return getOwnerLabel(detail?.owner)
  }, [detail?.owner, getOwnerLabel])

  const kindLabel = useMemo(() => {
    if (!detail?.response_kind) return '—'
    return response_kinds[detail.response_kind] || detail.response_kind
  }, [detail?.response_kind, response_kinds])

  const effectivenessLabel = useMemo(() => {
    if (!detail?.effectiveness) return '—'
    return effectiveness[detail.effectiveness] || detail.effectiveness
  }, [detail?.effectiveness, effectiveness])

  const editableOrDeletable = useMemo(() => {
    return ['not_submitted', 'rework'].includes(detail?.approval_status)
  }, [detail?.approval_status])

  return (
    <PageAccessGuard featureName='risk-management' requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Risk Response Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `Response Details` : 'Response Details'}
          subTitle={
            detail && (
              <span className="d-flex align-items-center gap-2 mt-1">
                <span className="text-muted fw-semibold">Risk: {detail.risk_ref}</span>
                <span className={`badge ${
                  detail.response_kind === 'mitigation'
                    ? 'bg-soft-success text-success'
                    : detail.response_kind === 'contingency'
                    ? 'bg-soft-warning text-warning'
                    : 'bg-soft-info text-info'
                } border text-capitalize px-2 py-1`}>
                  {kindLabel}
                </span>
                <StatusBadge value={detail.status} />
                <StatusBadge value={detail.approval_status} />
              </span>
            )
          }
          onBack={handleBack}
          api={{
            ...riskResponseApi,
            submit: riskResponseApi.submit,
          }}
          enableWorkflow={true}
          canSubmit={can.approve}
          onWorkflowSuccess={loadDetail}
          can={can}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          onSubmitEdit={handleSave}
          onCancelEdit={handleCancelEdit}
          submitting={submitting}
          canUpdate={can.update && editableOrDeletable}
          canDelete={can.delete && editableOrDeletable}
          onDelete={() => riskResponseApi.remove(responseId)}
          onDeleteSuccess={handleDeleteSuccess}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => riskResponseApi.getHistory(responseId)}
          historyModelName={`Risk Response: ${detail?.action_description || ''}`}
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <DetailsCard
                title="Response Specifications"
                isEditing={isEditing}
                editContent={
                  <Form onSubmit={handleSave}>
                    <Row className="g-3">
                      <DetailsFormField label="Kind" xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                          options={kindOptions}
                          value={formData.response_kind || ''}
                          onChange={(e) => setFormVal('response_kind', e.target.value)}
                          showIcon={false}
                          hidePlaceholderOption
                        />
                      </DetailsFormField>
                      
                      <DetailsFormField label="Owner" xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                          options={employeeOptions}
                          value={formData.owner || ''}
                          onChange={(e) => setFormVal('owner', e.target.value)}
                          placeholder="Select Owner"
                          showIcon={false}
                        />
                      </DetailsFormField>

                      <DetailsFormField
                        label="Due Date"
                        type="date"
                        value={formData.due_date || ''}
                        onChange={(e) => setFormVal('due_date', e.target.value)}
                        xl={3} lg={3} md={6}
                      />

                      <DetailsFormField label="Status" xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                          options={statusOptions}
                          value={formData.status || ''}
                          onChange={(e) => setFormVal('status', e.target.value)}
                          showIcon={false}
                          hidePlaceholderOption
                        />
                      </DetailsFormField>

                      <DetailsFormField
                        label="Cost Estimate"
                        required
                        type="number"
                        step="0.001"
                        value={formData.cost_estimate ?? ''}
                        onChange={(e) => setFormVal('cost_estimate', e.target.value)}
                        xl={3} lg={3} md={6}
                      />

                      <DetailsFormField label="Effectiveness" xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                          options={effectivenessOptions}
                          value={formData.effectiveness || ''}
                          onChange={(e) => setFormVal('effectiveness', e.target.value)}
                          showIcon={false}
                          hidePlaceholderOption
                        />
                      </DetailsFormField>

                      {['contingency', 'fallback'].includes(formData.response_kind) ? (
                        <DetailsFormField
                          label="Trigger Condition"
                          required
                          as="textarea"
                          rows={2}
                          value={formData.trigger_condition || ''}
                          onChange={(e) => setFormVal('trigger_condition', e.target.value)}
                          xl={6} lg={6} md={12}
                        />
                      ) : (
                        <Col xl={6} lg={6} md={12} />
                      )}

                      <DetailsFormField
                        label="Action Description"
                        required
                        as="textarea"
                        rows={3}
                        value={formData.action_description || ''}
                        onChange={(e) => setFormVal('action_description', e.target.value)}
                        xl={12} lg={12} md={12}
                      />
                    </Row>
                  </Form>
                }
              >
                <DetailsField label="Kind" xl={3} lg={3} md={6}>
                  <span className={`badge ${
                    detail.response_kind === 'mitigation'
                      ? 'bg-soft-success text-success'
                      : detail.response_kind === 'contingency'
                      ? 'bg-soft-warning text-warning'
                      : 'bg-soft-info text-info'
                  } border text-capitalize px-2 py-1`}>
                    {kindLabel}
                  </span>
                </DetailsField>
                <DetailsField label="Owner" value={ownerLabel} xl={3} lg={3} md={6} />
                <DetailsField label="Due Date" value={formatDate(detail.due_date)} xl={3} lg={3} md={6} />
                <DetailsField label="Status" xl={3} lg={3} md={6}>
                  <StatusBadge value={detail.status} />
                </DetailsField>

                <DetailsField label="Cost Estimate" xl={3} lg={3} md={6} fontMonospace>
                  {detail.cost_estimate != null ? formatCeil3Decimals(detail.cost_estimate) : '—'}
                </DetailsField>
                <DetailsField label="Effectiveness" value={effectivenessLabel} className="text-capitalize" xl={3} lg={3} md={6} />
                <DetailsField label="Approval Status" xl={3} lg={3} md={6}>
                  <StatusBadge value={detail.approval_status} />
                </DetailsField>
                <DetailsField label="Approved At" value={formatDate(detail.approved_at)} xl={3} lg={3} md={6} />

                <DetailsField label="Created By" value={detail.created_by || '—'} xl={3} lg={3} md={6} />
                <DetailsField label="Created At" value={formatDate(detail.created_at)} xl={3} lg={3} md={6} />
                <DetailsField label="Last Updated" value={formatDate(detail.updated_at)} xl={3} lg={3} md={6} />
                <DetailsField label="" xl={3} lg={3} md={6} />

                {detail.trigger_condition && (
                  <DetailsField label="Trigger Condition" value={detail.trigger_condition} xl={12} lg={12} />
                )}
                <DetailsField label="Action Description" value={detail.action_description} xl={12} lg={12} />

                <Col xs={12}>
                  <hr className="my-2" />
                  <div className="d-flex justify-content-end">
                    <SignatoryApprovalButton
                      signatory_details={detail.signatory_details}
                      signatory_history={detail.signatory_history}
                      objectId={detail.id}
                      modelName="RiskResponse"
                      status={detail.approval_status}
                      uiPermissions={can}
                      onActionSuccess={loadDetail}
                    />
                  </div>
                </Col>
              </DetailsCard>
            </Col>
          </Row>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

