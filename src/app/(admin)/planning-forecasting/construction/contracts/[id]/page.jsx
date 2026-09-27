'use client'

import { useCallback, useEffect, useState, useMemo } from 'react'
import { Form, Row, Col, Table, Card, CardBody } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import StatusBadge from '@/components/planning/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'

import { contractApi, contractMilestoneApi } from '../../utils/constructionApi'
import MilestoneModal from '../../_features/contracts/modals/MilestoneModal'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount, ceilTo3Decimals, formatMoney } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

export default function ContractDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('construction-contract', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'approve'
  ])

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    company: '',
    project: '',
    title: '',
    client_name: '',
    client_ref: '',
    contract_type: 'item_rate',
    contract_value: '',
    currency: '',
    cost_center: '',
    retention_pct: '',
    retention_cap_pct: '',
    mobilization_advance_pct: '',
    advance_recovery_pct: '',
    defect_liability_days: '',
    start_date: '',
    completion_date: '',
    has_escalation: false,
    escalation_formula: '',
  })

  const msModal = useModal()

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setApiError(null)
    try {
      const d = await contractApi.get(id)
      const res = d?.data || d
      setDetail(res)
      setFormData({
        company: res.company || '',
        project: res.project_code || res.project || '',
        title: res.title || '',
        client_name: res.client_name || '',
        client_ref: res.client_ref || '',
        contract_type: res.contract_type || 'item_rate',
        contract_value: res.contract_value != null ? ceilTo3Decimals(res.contract_value).toFixed(3) : '',
        currency: res.currency || '',
        cost_center: res.cost_center || '',
        retention_pct: res.retention_pct != null ? ceilTo3Decimals(res.retention_pct).toFixed(3) : '',
        retention_cap_pct: res.retention_cap_pct != null ? ceilTo3Decimals(res.retention_cap_pct).toFixed(3) : '',
        mobilization_advance_pct: res.mobilization_advance_pct != null ? ceilTo3Decimals(res.mobilization_advance_pct).toFixed(3) : '',
        advance_recovery_pct: res.advance_recovery_pct != null ? ceilTo3Decimals(res.advance_recovery_pct).toFixed(3) : '',
        defect_liability_days: res.defect_liability_days || '',
        start_date: res.start_date || '',
        completion_date: res.completion_date || '',
        has_escalation: !!res.has_escalation,
        escalation_formula: typeof res.escalation_formula === 'object' && res.escalation_formula
          ? (res.escalation_formula.formula || JSON.stringify(res.escalation_formula))
          : (res.escalation_formula || ''),
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load contract details.', 'danger')
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  const companyId = detail?.company || formData.company || ''

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(contractApi.getUtils, {
    company: {
      value: companyId,
      queryParamKey: 'company_id',
    },
    project: {
      value: formData.project || '',
      dependsOn: 'company',
      apiKey: 'project',
      queryParamKey: 'project_code',
      responseKey: 'projects',
      searchParam: 'project_search',
      pageParam: 'projects_page',
      label: 'Project',
      valueKey: 'project_code',
      labelKey: (item) => `${item.project_name} (${item.project_code})`,
    },
    currency: {
      value: formData.currency || '',
      dependsOn: 'company',
      apiKey: 'currency',
      queryParamKey: 'currency_id',
      responseKey: 'currency',
      searchParam: 'currency_search',
      pageParam: 'currency_page',
      label: 'Currency',
      valueKey: 'id',
      labelKey: 'name',
    },
    cost_center: {
      value: formData.cost_center || '',
      dependsOn: 'company',
      apiKey: 'cost_center',
      queryParamKey: 'cost_center_id',
      responseKey: 'cost_center',
      searchParam: 'cost_center_search',
      pageParam: 'cost_center_page',
      label: 'Cost Center',
      valueKey: 'id',
      labelKey: 'cost_center_name',
    },
    contract_type: {
      apiKey: 'static',
      responseKey: 'contract_typer_choice',
      queryParamKey: 'contract_type',
      label: 'Contract Type',
      valueKey: 'id',
      labelKey: 'name',
    },
    status: {
      apiKey: 'static',
      responseKey: 'status',
      queryParamKey: 'status',
      label: 'Status',
      valueKey: 'id',
      labelKey: 'name',
    },
  }, {
    syncUrl: false,
  })

  const staticUtils = useMemo(() => {
    const typer = {}
    const statusMap = {}
    ;(options.contract_type || []).forEach((o) => {
      typer[o.value] = o.label
    })
    ;(options.status || []).forEach((o) => {
      statusMap[o.value] = o.label
    })
    return {
      contract_typer_choice: typer,
      status: statusMap,
    }
  }, [options.contract_type, options.status])



  const handleFormChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        company: detail.company || '',
        project: detail.project_code || detail.project || '',
        title: detail.title || '',
        client_name: detail.client_name || '',
        client_ref: detail.client_ref || '',
        contract_type: detail.contract_type || 'item_rate',
        contract_value: detail.contract_value != null ? ceilTo3Decimals(detail.contract_value).toFixed(3) : '',
        currency: detail.currency || '',
        cost_center: detail.cost_center || '',
        retention_pct: detail.retention_pct != null ? ceilTo3Decimals(detail.retention_pct).toFixed(3) : '',
        retention_cap_pct: detail.retention_cap_pct != null ? ceilTo3Decimals(detail.retention_cap_pct).toFixed(3) : '',
        mobilization_advance_pct: detail.mobilization_advance_pct != null ? ceilTo3Decimals(detail.mobilization_advance_pct).toFixed(3) : '',
        advance_recovery_pct: detail.advance_recovery_pct != null ? ceilTo3Decimals(detail.advance_recovery_pct).toFixed(3) : '',
        defect_liability_days: detail.defect_liability_days || '',
        start_date: detail.start_date || '',
        completion_date: detail.completion_date || '',
        has_escalation: !!detail.has_escalation,
        escalation_formula: typeof detail.escalation_formula === 'object' && detail.escalation_formula
          ? (detail.escalation_formula.formula || JSON.stringify(detail.escalation_formula))
          : (detail.escalation_formula || ''),
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.project || !formData.title || !formData.contract_value) {
      showToast('Project, title and value are required.', 'warning')
      return
    }

    let escalationFormula = null
    if (formData.has_escalation && formData.escalation_formula) {
      try {
        escalationFormula = JSON.parse(formData.escalation_formula)
      } catch {
        escalationFormula = { formula: formData.escalation_formula }
      }
    }

    setSubmitting(true)
    try {
      const body = {
        project: formData.project,
        title: formData.title,
        client_name: formData.client_name || '',
        client_ref: formData.client_ref || '',
        contract_type: formData.contract_type,
        contract_value: ceilTo3Decimals(formData.contract_value).toFixed(3),
        currency: formData.currency || null,
        cost_center: formData.cost_center || null,
        retention_pct: formData.retention_pct ? ceilTo3Decimals(formData.retention_pct).toFixed(3) : null,
        retention_cap_pct: formData.retention_cap_pct ? ceilTo3Decimals(formData.retention_cap_pct).toFixed(3) : null,
        mobilization_advance_pct: formData.mobilization_advance_pct ? ceilTo3Decimals(formData.mobilization_advance_pct).toFixed(3) : null,
        advance_recovery_pct: formData.advance_recovery_pct ? ceilTo3Decimals(formData.advance_recovery_pct).toFixed(3) : null,
        defect_liability_days: formData.defect_liability_days !== '' ? Number(formData.defect_liability_days) : null,
        start_date: formData.start_date || null,
        completion_date: formData.completion_date || null,
        has_escalation: !!formData.has_escalation,
        escalation_formula: escalationFormula,
      }
      await contractApi.update(id, body)
      showToast('Contract updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update contract.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }



  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      loadDetail()
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  return (
    <PageAccessGuard featureName="construction-contract" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Contract Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Contract...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={contractApi}
              modelName="Contract"
              title={detail ? `${detail.contract_no} · ${detail.title}` : 'Contract Details'}
              subTitle={
                detail && (
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <StatusBadge value={detail.status} status_display={staticUtils.status[detail.status] || detail.status_display} />
                    {detail.project_code && (
                      <small className="text-muted font-monospace">{detail.project_code}</small>
                    )}
                  </div>
                )
              }
              fallbackUrl={`/planning-forecasting/construction?tab=contracts${companyId ? `&company_id=${companyId}` : ''}`}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              onDelete={() => contractApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=contracts${companyId ? `&company_id=${companyId}` : ''}`)}
              historyFetchData={() => contractApi.getHistory(id)}
              canUpdate={can.update && detail.status === 'draft'}
              canDelete={can.delete && detail.status === 'draft'}
              enableWorkflow={true}
              canSubmit={can.approve}
              onWorkflowSuccess={() => {
                loadDetail()
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Contract Specifications"
                  isEditing={isEditing}
                  editContent={
                    <Form onSubmit={handleSubmitEdit}>
                      <Row className="g-3">
                        <DetailsFormField
                          label="Title"
                          required
                          type="text"
                          value={formData.title}
                          onChange={(e) => handleFormChange('title', e.target.value)}
                        />
                        <DetailsFormField label="Project" required xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={options.project || []}
                            fetchOptions={fetchers.project}
                            value={formData.project || ''}
                            onChange={(e) => handleFormChange('project', e.target.value)}
                            placeholder="Select project"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Client Name"
                          type="text"
                          value={formData.client_name}
                          onChange={(e) => handleFormChange('client_name', e.target.value)}
                        />
                        <DetailsFormField
                          label="Client Ref"
                          type="text"
                          value={formData.client_ref}
                          onChange={(e) => handleFormChange('client_ref', e.target.value)}
                        />
                        <DetailsFormField label="Contract Type" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={options.contract_type || []}
                            value={formData.contract_type}
                            onChange={(e) => handleFormChange('contract_type', e.target.value)}
                            placeholder="Select contract type"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Contract Value"
                          required
                          type="number"
                          step="0.001"
                          value={formData.contract_value}
                          onChange={(e) => handleFormChange('contract_value', e.target.value)}
                        />
                        <DetailsFormField label="Currency" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={options.currency || []}
                            fetchOptions={fetchers.currency}
                            value={formData.currency}
                            onChange={(e) => handleFormChange('currency', e.target.value)}
                            placeholder="Select currency"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField label="Cost Center" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={options.cost_center || []}
                            fetchOptions={fetchers.cost_center}
                            value={formData.cost_center}
                            onChange={(e) => handleFormChange('cost_center', e.target.value)}
                            placeholder="Select cost center"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Start Date"
                          type="date"
                          value={formData.start_date}
                          onChange={(e) => handleFormChange('start_date', e.target.value)}
                        />
                        <DetailsFormField
                          label="Completion Date"
                          type="date"
                          value={formData.completion_date}
                          onChange={(e) => handleFormChange('completion_date', e.target.value)}
                        />
                        <DetailsFormField
                          label="DLP (days)"
                          type="number"
                          value={formData.defect_liability_days}
                          onChange={(e) => handleFormChange('defect_liability_days', e.target.value)}
                        />
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="Contract No" value={detail.contract_no} fontMonospace />
                  <DetailsField label="Title" value={detail.title} />
                  <DetailsField label="Project" value={detail.project_name ? `${detail.project_name} (${detail.project_code})` : detail.project_code} />
                  <DetailsField label="Client Name" value={detail.client_name} />
                  <DetailsField label="Client Ref" value={detail.client_ref} fontMonospace />
                  <DetailsField label="Contract Type" value={staticUtils.contract_typer_choice[detail.contract_type] || detail.contract_type_display || detail.contract_type} />
                  <DetailsField label="Contract Value" value={detail.contract_value != null ? `${formatMoney(detail.contract_value)} ${detail.currency_code || ''}` : '—'} fontMonospace />
                  {/* original_value is only stamped on first approval, so before that a
                      zero is "not awarded yet", not "awarded for nothing". */}
                  <DetailsField label="Original Value" value={Number(detail.original_value) ? `${formatMoney(detail.original_value)} ${detail.currency_code || ''}` : 'Set on approval'} fontMonospace />
                  <DetailsField label="Window" value={detail.start_date ? `${formatDate(detail.start_date)} → ${detail.completion_date ? formatDate(detail.completion_date) : '—'}` : '—'} />
                  <DetailsField label="Defect Liability" value={detail.defect_liability_days ? `${detail.defect_liability_days} days` : '—'} />
                  <DetailsField label="Approved By" value={detail.approved_by || '—'} />
                  <DetailsField label="Approved At" value={detail.approved_at ? formatDate(detail.approved_at) : '—'} />

                  <Col xs={12}>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-end">
                      <SignatoryApprovalButton
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="Contract"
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

              <Col xs={12}>
                <DetailsCard
                  title="Financial & Escalation Details"
                  isEditing={isEditing}
                  editContent={
                    <Form onSubmit={handleSubmitEdit}>
                      <Row className="g-3">
                        <DetailsFormField
                          label="Retention %"
                          type="number"
                          step="0.01"
                          value={formData.retention_pct}
                          onChange={(e) => handleFormChange('retention_pct', e.target.value)}
                        />
                        <DetailsFormField
                          label="Retention Cap %"
                          type="number"
                          step="0.01"
                          value={formData.retention_cap_pct}
                          onChange={(e) => handleFormChange('retention_cap_pct', e.target.value)}
                        />
                        <DetailsFormField
                          label="Mobilization Advance %"
                          type="number"
                          step="0.01"
                          value={formData.mobilization_advance_pct}
                          onChange={(e) => handleFormChange('mobilization_advance_pct', e.target.value)}
                        />
                        <DetailsFormField
                          label="Advance Recovery %"
                          type="number"
                          step="0.01"
                          value={formData.advance_recovery_pct}
                          onChange={(e) => handleFormChange('advance_recovery_pct', e.target.value)}
                        />
                        <DetailsFormField label="" xl={3} lg={4} sm={6}>
                          <Form.Group className="d-flex align-items-center h-100 pt-3">
                            <Form.Check
                              type="switch"
                              id="escalation-switch"
                              label="Has price escalation"
                              checked={!!formData.has_escalation}
                              onChange={(e) => handleFormChange('has_escalation', e.target.checked)}
                            />
                          </Form.Group>
                        </DetailsFormField>
                        {formData.has_escalation && (
                          <DetailsFormField
                            label="Escalation Formula"
                            type="text"
                            value={formData.escalation_formula}
                            onChange={(e) => handleFormChange('escalation_formula', e.target.value)}
                            placeholder="e.g. 0.4*(M1/M0)+0.6"
                            xl={6}
                          />
                        )}
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="Retention %" value={detail.retention_pct != null ? `${formatMoney(detail.retention_pct)}%` : '—'} fontMonospace />
                  <DetailsField label="Retention Cap %" value={detail.retention_cap_pct != null ? `${formatMoney(detail.retention_cap_pct)}%` : '—'} fontMonospace />
                  <DetailsField label="Advance %" value={detail.mobilization_advance_pct != null ? `${formatMoney(detail.mobilization_advance_pct)}%` : '—'} fontMonospace />
                  <DetailsField label="Advance Recovery %" value={detail.advance_recovery_pct != null ? `${formatMoney(detail.advance_recovery_pct)}%` : '—'} fontMonospace />
                  <DetailsField label="Price Escalation" value={detail.has_escalation ? 'Yes' : 'No'} />
                  {detail.has_escalation && (
                    <DetailsField
                      label="Escalation Formula"
                      value={
                        typeof detail.escalation_formula === 'object' && detail.escalation_formula
                          ? (detail.escalation_formula.formula || JSON.stringify(detail.escalation_formula))
                          : (detail.escalation_formula || '—')
                      }
                      xl={6}
                    />
                  )}
                  <DetailsField label="Created At" value={detail.created_at ? formatDate(detail.created_at) : '—'} />
                  <DetailsField label="Updated At" value={detail.updated_at ? formatDate(detail.updated_at) : '—'} />
                </DetailsCard>
              </Col>

              {!isEditing && (
                <>
                  <Col xs={12}>
                    <Card className="border">
                      <CardBody className="p-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:flag-broken" className="text-primary" />Contract Milestones
                          </h6>
                          {can.update && (
                            <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={msModal.show}>
                              Add Milestone
                            </AppButton>
                          )}
                        </div>
                        {(detail.milestones || []).length === 0 ? (
                          <span className="text-muted small">No milestones assigned.</span>
                        ) : (
                          <Table responsive bordered hover className="align-middle mb-0">
                            <thead className="bg-light-subtle">
                              <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                                <th>Name</th>
                                <th>Value</th>
                                <th>Trigger</th>
                                <th>Target %</th>
                                <th>Target Date</th>
                                <th style={{ width: '120px' }}>Status</th>
                                {can.update && <th style={{ width: '60px' }} />}
                              </tr>
                            </thead>
                            <tbody>
                              {detail.milestones.map((m) => (
                                <tr key={m.id}>
                                  <td className="fw-medium">{m.name}{m.milestone && ` · ${detail.project_code}`}</td>
                                  <td>{formatAmount(m.milestone_value || 0)}</td>
                                  <td className="text-capitalize small">{m.trigger_display || m.trigger}</td>
                                  <td>{m.target_pct != null ? `${m.target_pct}%` : '—'}</td>
                                  <td className="small">{m.target_date ? formatDate(m.target_date) : '—'}</td>
                                  <td><StatusBadge value={m.status} status_display={m.status_display} /></td>
                                  {can.update && (
                                    <td className="text-end">
                                      <AppButton
                                        variant="soft-danger"
                                        size="sm"
                                        icon="solar:trash-bin-trash-broken"
                                        loading={acting}
                                        onClick={() => act(() => contractMilestoneApi.remove(m.id), 'Milestone removed.')}
                                      />
                                    </td>
                                  )}
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        )}
                      </CardBody>
                    </Card>
                  </Col>
                </>
              )}
            </Row>

            <MilestoneModal
              show={msModal.open}
              onHide={msModal.hide}
              contractId={detail.id}
              onSaved={loadDetail}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
