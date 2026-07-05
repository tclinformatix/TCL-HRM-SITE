'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Card, Col, Form, Row, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { formatAmount, formatCeil3Decimals, ceilTo3Decimals } from '@/utils/numberFormatter'
import { versionApi, lineApi, budgetCategoryApi, budgetApi } from '../../_features/budget/utils/budgetApi'
import LineModal from '../../_features/budget/components/LineModal'





export default function BudgetVersionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()

  const projectCode = decodeURIComponent(params.code)
  const id = params.id
  const companyId = searchParams.get('company_id') || ''

  const { loading: permissionsLoading, can } = useModulePermissions('project-budget', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'freeze',
    'revise',
    'sync-actuals',
    'audit-view',
    'audit-view-model',
  ])

  // Fetch lookups from versions utility endpoint
  const {
    version_type = {},
    initLoading: utilsLoading,
  } = useModuleUtils(
    versionApi.utils,
    {
      version_type: { default: {} },
    },
    { companyId }
  )

  const versionTypeOptions = useOpt(version_type)

  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(true)
  const [lines, setLines] = useState([])
  const [linesLoading, setLinesLoading] = useState(true)
  const [categories, setCategories] = useState([])
  const [acting, setActing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({})
  const [editingLine, setEditingLine] = useState(null)
  const [budget, setBudget] = useState(null)

  const lineModal = useModal()

  // Confirm dialog state
  const [confirmConfig, setConfirmConfig] = useState({
    show: false,
    action: null,
    payload: null,
    title: '',
    message: '',
    variant: 'primary',
    icon: 'solar:info-circle-broken',
  })

  // Load Version Detail
  const loadDetail = useCallback(async () => {
    if (!id) return
    setDetailLoading(true)
    try {
      const data = await versionApi.get(id)
      setDetail(data?.data || data)
    } catch (err) {
      showToast(err.message || 'Failed to load version details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [id])

  // Load Lines
  const loadLines = useCallback(async () => {
    if (!id) return
    setLinesLoading(true)
    try {
      const data = await lineApi.list(id)
      setLines(data?.data || data || [])
    } catch (err) {
      showToast(err.message || 'Failed to load lines.', 'danger')
    } finally {
      setLinesLoading(false)
    }
  }, [id])

  // Load Categories for the line form dropdown
  const loadCategories = useCallback(async () => {
    if (!companyId) return
    try {
      const res = await budgetCategoryApi.list(companyId)
      setCategories(res?.results || res || [])
    } catch (err) {
      showToast(err.message || 'Failed to load categories.', 'danger')
    }
  }, [companyId])

  useEffect(() => {
    loadDetail()
    loadLines()
    loadCategories()
  }, [loadDetail, loadLines, loadCategories])

  useEffect(() => {
    if (detail?.budget) {
      budgetApi.get(detail.budget).then(res => {
        setBudget(res?.data || res)
      }).catch(() => {})
    }
  }, [detail?.budget])

  // Sync Form Data when toggling Edit mode
  useEffect(() => {
    if (detail) {
      setFormData({
        version_type: detail.version_type || 'revised',
        contingency_amount: detail.contingency_amount ?? '',
        description: detail.description || '',
      })
    }
  }, [isEditing, detail])

  const setFormVal = (k, v) => setFormData((f) => ({ ...f, [k]: v }))

  const handleBack = () => {
    router.push(`/planning-forecasting/projects/${projectCode}?tab=budget&company_id=${companyId}`)
  }

  const handleSave = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        budget: detail.budget,
        version_type: formData.version_type,
        contingency_amount: formData.contingency_amount === '' ? null : ceilTo3Decimals(formData.contingency_amount),
        description: formData.description,
      }
      await versionApi.update(id, payload)
      showToast('Version updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail()
    } catch (err) {
      showToast(err.message || 'Failed to update version.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const triggerConfirm = (action, title, message, variant = 'primary', icon = 'solar:info-circle-broken', payload = null) => {
    setConfirmConfig({
      show: true,
      action,
      payload,
      title,
      message,
      variant,
      icon,
    })
  }

  const handleConfirmAction = async () => {
    const { action, payload } = confirmConfig
    setConfirmConfig((prev) => ({ ...prev, show: false }))
    setActing(true)
    try {
      if (action === 'freeze') {
        await versionApi.freeze(detail.id)
        showToast('Version frozen successfully.', 'success')
      } else if (action === 'syncActuals') {
        await versionApi.syncActuals(detail.id)
        showToast('Actuals synchronized successfully.', 'success')
      } else if (action === 'revise') {
        const r = await versionApi.createRevision(detail.id)
        showToast('Revision created successfully.', 'success')
        const nid = (r?.data || r)?.id
        if (nid) {
          router.push(`/planning-forecasting/projects/${projectCode}/budget-versions/${nid}?company_id=${companyId}`)
        }
        return
      } else if (action === 'deleteLine') {
        await lineApi.remove(payload.id)
        showToast('Line removed.', 'success')
      }
      await loadDetail()
      await loadLines()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const isDraft = detail?.status?.toLowerCase() === 'draft'
  const categoryOptions = useOpt(categories, 'id', 'name')

  return (
    <PageAccessGuard featureName="project-budget" requiredAction="view">
      <ModuleStateGuard
        initLoading={permissionsLoading || detailLoading || linesLoading || utilsLoading}
        subName="Planning & Forecasting"
        title="Budget Version Details"
        message="Loading details..."
      >
        <DetailsPageHeader
          record={detail}
          title={detail ? `v${detail.version_no} · ${detail.budget_title || 'Budget Version'}` : 'Budget Version Details'}
          subTitle={
            detail && (
              <div className="d-flex align-items-center gap-2 mt-0.5">
                <Badge bg="light" className="text-capitalize border text-dark fs-12 px-2 py-1">
                  {detail.status}
                </Badge>
                {detail.is_current && <Badge bg="warning" className="text-dark fs-12 px-2 py-1">Current</Badge>}
                {detail.is_baseline && <Badge bg="info" className="text-white fs-12 px-2 py-1">Baseline</Badge>}
              </div>
            )
          }
          onBack={handleBack}
          api={{
            ...versionApi,
            delete: versionApi.remove,
          }}
          can={can}
          enableWorkflow={true}
          onWorkflowSuccess={loadDetail}
          canUpdate={isDraft && can.update}
          setIsEditing={setIsEditing}
          isEditing={isEditing}
          onSubmitEdit={handleSave}
          onCancelEdit={() => setIsEditing(false)}
          submitting={submitting}
          canDelete={isDraft && can.delete}
          onDelete={() => versionApi.remove(detail.id)}
          onDeleteSuccess={handleBack}
          showHistory={true}
          canHistory={can.auditView}
          historyFetchData={() => versionApi.history(detail?.id)}
          historyModelName={`Budget Version: v${detail?.version_no} (${detail?.budget_title})`}
          extraActions={
            detail && (
              <>
                {detail.can_freeze && can.freeze && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:lock-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'freeze',
                        'Freeze Version',
                        'Are you sure you want to freeze this budget version? Edits will be locked.',
                        'success',
                        'solar:lock-broken'
                      )
                    }
                  >
                    Freeze
                  </AppButton>
                )}
                {['frozen', 'approved'].includes(detail.status?.toLowerCase()) && can.syncActuals && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:refresh-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'syncActuals',
                        'Sync Actuals',
                        'Are you sure you want to synchronize actuals for this version?',
                        'secondary',
                        'solar:refresh-broken'
                      )
                    }
                  >
                    Sync Actuals
                  </AppButton>
                )}
                {detail.is_baseline && can.revise && (
                  <AppButton
                    variant="soft-warning"
                    size="sm"
                    icon="solar:copy-broken"
                    loading={acting}
                    onClick={() =>
                      triggerConfirm(
                        'revise',
                        'Create Revision',
                        'Are you sure you want to create a new draft revision from this version?',
                        'warning',
                        'solar:copy-broken'
                      )
                    }
                  >
                    Revise
                  </AppButton>
                )}
              </>
            )
          }
        />

        {detail && (
          <Row className="g-3">
            <Col xs={12}>
              <div className="d-flex flex-column gap-3 mb-3">
                {/* Details Card */}
                <DetailsCard
                  title="Version Specifications"
                  isEditing={isEditing}
                  editContent={
                    <Form onSubmit={handleSave}>
                      <Row className="g-3">
                        <DetailsFormField label="Version Type" xl={6} lg={6} md={12}>
                          <UniversalSearchableDropdown
                            options={versionTypeOptions}
                            value={formData.version_type}
                            onChange={(e) => setFormVal('version_type', e.target.value)}
                            showIcon={false}
                            hidePlaceholderOption
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Contingency Amount"
                          type="number"
                          value={formData.contingency_amount ?? ''}
                          onChange={(e) => setFormVal('contingency_amount', e.target.value)}
                          xl={6} lg={6} md={12}
                        />
                        <DetailsFormField
                          label="Description"
                          as="textarea"
                          rows={2}
                          value={formData.description || ''}
                          onChange={(e) => setFormVal('description', e.target.value)}
                          xl={12} lg={12} md={12}
                        />
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="Version Number" value={`v${detail.version_no}`} fontMonospace xl={3} lg={3} md={6} />
                  <DetailsField label="Version Type" value={detail.version_type} className="text-capitalize" xl={3} lg={3} md={6} />
                  <DetailsField label="Total Planned Cost" value={detail.total_planned_cost ? formatAmount(detail.total_planned_cost) : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Contingency Amount" value={detail.contingency_amount ? formatAmount(detail.contingency_amount) : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Is Baseline" value={detail.is_baseline ? 'Yes' : 'No'} xl={3} lg={3} md={6} />
                  <DetailsField label="Is Current" value={detail.is_current ? 'Yes' : 'No'} xl={3} lg={3} md={6} />
                  <DetailsField label="Created At" value={detail.created_at ? new Date(detail.created_at).toLocaleString() : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Last Updated" value={detail.updated_at ? new Date(detail.updated_at).toLocaleString() : '—'} xl={3} lg={3} md={6} />
                  <DetailsField label="Description" value={detail.description} xl={12} lg={12} />
                </DetailsCard>

                {/* Lines Table Card */}
                <Card className="border shadow-sm">
                  <Card.Header className="bg-light-subtle d-flex align-items-center justify-content-between py-2 border-bottom">
                    <h6 className="mb-0 fw-semibold text-primary">Budget Lines ({lines.length})</h6>
                    {isDraft && can.update && (
                      <AppButton
                        variant="primary"
                        size="sm"
                        icon="solar:add-circle-broken"
                        onClick={() => {
                          setEditingLine(null)
                          lineModal.show()
                        }}
                      >
                        Add Line
                      </AppButton>
                    )}
                  </Card.Header>
                  <Card.Body className="p-0">
                    {lines.length === 0 ? (
                      <InfoAlert variant="info" className="m-3">
                        No budget lines. Add lines, or load from BOQ / resource costs.
                      </InfoAlert>
                    ) : (
                      <Table responsive bordered hover className="align-middle mb-0">
                        <thead className="bg-light-subtle">
                          <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                            <th>Description</th>
                            <th>Category</th>
                            <th>Cost Type</th>
                            <th>Cost Center</th>
                            <th>Dept</th>
                            <th className="text-end">Qty</th>
                            <th className="text-end">Rate</th>
                            <th className="text-end">Planned</th>
                            {isDraft && <th className="text-end">Actions</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {lines.map((l) => (
                            <tr key={l.id}>
                              <td>{l.description || '—'}</td>
                              <td>{l.category_name || '—'}</td>
                              <td className="text-capitalize">{l.cost_type}</td>
                              <td>{l.cost_center_name || '—'}</td>
                              <td>{l.department_ref || '—'}</td>
                              <td className="text-end">
                                {l.quantity != null ? formatCeil3Decimals(l.quantity) : '—'} {l.unit || ''}
                              </td>
                              <td className="text-end">
                                {l.unit_rate != null ? formatCeil3Decimals(l.unit_rate) : '—'}
                              </td>
                              <td className="text-end fw-semibold">
                                {formatAmount(l.planned_amount_base ?? l.planned_amount ?? 0)}
                              </td>
                              {isDraft && (
                                <td className="text-end text-nowrap">
                                  {can.update && (
                                    <AppButton
                                      variant="soft-secondary"
                                      size="sm"
                                      icon="solar:pen-2-broken"
                                      onClick={() => {
                                        setEditingLine(l)
                                        lineModal.show()
                                      }}
                                    />
                                  )}
                                  {can.update && (
                                    <AppButton
                                      variant="soft-danger"
                                      size="sm"
                                      icon="solar:trash-bin-trash-broken"
                                      className="ms-1"
                                      onClick={() =>
                                        triggerConfirm(
                                          'deleteLine',
                                          'Delete Budget Line',
                                          `Are you sure you want to delete the budget line "${l.description}"?`,
                                          'danger',
                                          'solar:trash-bin-trash-broken',
                                          l
                                        )
                                      }
                                    />
                                  )}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Card.Body>
                </Card>
              </div>
            </Col>

            {detail?.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
              <Col xs={12}>
                <SignatoryCard
                  signatory_details={detail.signatory_details}
                  signatory_history={detail.signatory_history}
                  objectId={detail.id}
                  modelName="BudgetVersion"
                  status={detail.status}
                  uiPermissions={can}
                  onActionSuccess={loadDetail}
                />
              </Col>
            )}
          </Row>
        )}

        {/* Create/Edit Line Modal */}
        <LineModal
          show={lineModal.open}
          onHide={lineModal.hide}
          versionId={id}
          record={editingLine}
          companyId={companyId}
          projectCode={projectCode}
          defaultScheduleId={budget?.linked_schedule}
          onSuccess={() => {
            loadLines()
            loadDetail()
          }}
        />


        {/* Action Confirmation Modal */}
        <ActionConfirmModal
          show={confirmConfig.show}
          onHide={() => setConfirmConfig((prev) => ({ ...prev, show: false }))}
          onConfirm={handleConfirmAction}
          actionName={confirmConfig.title}
          variant={confirmConfig.variant}
          icon={confirmConfig.icon}
          message={confirmConfig.message}
          submitting={acting}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
