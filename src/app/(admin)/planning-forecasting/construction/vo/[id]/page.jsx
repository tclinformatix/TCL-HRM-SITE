'use client'

import { useCallback, useEffect, useState } from 'react'
import { Form, Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import SignatoryCard from '@/components/signatory/SignatoryCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import EntityLink from '@/components/planning/EntityLink'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'

import { variationOrderApi } from '../../utils/constructionApi'
import VoLineModal from '../../_features/vo/modals/VoLineModal'
import useVoLinesTableConfig from '../../_features/vo/hooks/useVoLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount, ceilTo3Decimals } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

const n = (v) => Number(v) || 0

export default function VariationOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('construction-vouchers', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Line pagination states
  const [linePage, setLinePage] = useState(() => Number(searchParams.get('line_page')) || 1)
  const [linePageSize, setLinePageSize] = useState(() => Number(searchParams.get('line_page_size')) || 20)
  const [linePagination, setLinePagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalRecords: 0,
  })

  // Sync state to URL search params
  useEffect(() => {
    const paramsObj = new URLSearchParams(window.location.search)
    let changed = false
    if (Number(paramsObj.get('line_page')) !== linePage) {
      paramsObj.set('line_page', String(linePage))
      changed = true
    }
    if (Number(paramsObj.get('line_page_size')) !== linePageSize) {
      paramsObj.set('line_page_size', String(linePageSize))
      changed = true
    }
    if (changed) {
      router.replace(`${window.location.pathname}?${paramsObj.toString()}`, { scroll: false })
    }
  }, [linePage, linePageSize, router])

  // Sync URL search params to state
  useEffect(() => {
    const urlPage = Number(searchParams.get('line_page')) || 1
    const urlSize = Number(searchParams.get('line_page_size')) || 20
    if (urlPage !== linePage) {
      setLinePage(urlPage)
    }
    if (urlSize !== linePageSize) {
      setLinePageSize(urlSize)
    }
  }, [searchParams, linePage, linePageSize])

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    vo_type: 'addition',
    contract_value_impact: '',
    time_impact_days: '',
    scope_change_request: '',
    description: '',
    justification: '',
  })

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const loadLines = useCallback(async (page = linePage, size = linePageSize) => {
    if (!id) return
    try {
      const linesData = await variationOrderApi.fetchLines(id, {
        page,
        page_size: size,
      })
      setLines(linesData?.results || linesData || [])
      if (linesData && typeof linesData === 'object' && 'current_page' in linesData) {
        setLinePagination({
          currentPage: linesData.current_page || 1,
          totalPage: linesData.total_pages || 1,
          totalRecords: linesData.count || 0,
        })
      } else {
        const total = Array.isArray(linesData) ? linesData.length : 0
        setLinePagination({
          currentPage: 1,
          totalPage: 1,
          totalRecords: total,
        })
      }
    } catch (err) {
      showToast(err.message || 'Failed to load VO lines.', 'danger')
    }
  }, [id, linePage, linePageSize])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await variationOrderApi.get(id)
      const data = res?.data || res
      setDetail(data)

      setFormData({
        title: data.title || '',
        vo_type: data.vo_type || 'addition',
        contract_value_impact: data.contract_value_impact != null ? ceilTo3Decimals(data.contract_value_impact).toFixed(3) : '',
        time_impact_days: data.time_impact_days != null ? String(data.time_impact_days) : '',
        scope_change_request: data.scope_change_request || '',
        description: data.description || '',
        justification: data.justification || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load variation order details.', 'danger')
      }
    } finally {
      if (showLoading === true) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  useEffect(() => {
    loadLines(linePage, linePageSize)
  }, [loadLines, linePage, linePageSize, refreshKey])

  const {
    options,
    fetchers,
  } = useDependencyDropdowns(variationOrderApi.getUtils, {
    company: {
      value: detail?.company || '',
      queryParamKey: 'company_id',
    },
    project: {
      value: detail?.project || '',
      queryParamKey: 'project_code',
    },
    scope_change_request: {
      dependsOn: 'project',
      apiKey: 'scope_change_request',
      queryParamKey: 'project_code',
      value: formData.scope_change_request,
      valueKey: 'id',
      labelKey: (cr) => `${cr.cr_number} — ${cr.title}`,
    },
  }, {
    syncUrl: false,
  })

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        title: detail.title || '',
        vo_type: detail.vo_type || 'addition',
        contract_value_impact: detail.contract_value_impact != null ? ceilTo3Decimals(detail.contract_value_impact).toFixed(3) : '',
        time_impact_days: detail.time_impact_days != null ? String(detail.time_impact_days) : '',
        scope_change_request: detail.scope_change_request || '',
        description: detail.description || '',
        justification: detail.justification || '',
      })
    }
    setIsEditing(false)
  }

  const handleSubmitEdit = async (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    if (!formData.title) {
      showToast('Title is required.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        contract: detail.contract,
        title: formData.title,
        vo_type: formData.vo_type,
        contract_value_impact: formData.contract_value_impact ? ceilTo3Decimals(formData.contract_value_impact).toFixed(3) : '0.000',
        time_impact_days: formData.time_impact_days ? Number(formData.time_impact_days) : 0,
        scope_change_request: formData.scope_change_request || null,
        description: formData.description || '',
        justification: formData.justification || '',
      }
      await variationOrderApi.update(id, body)
      showToast('Variation order updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail(false)
    } catch (err) {
      showToast(err.message || 'Failed to update variation order.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }



  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadDetail(false)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleAddLine = () => {
    setActiveLine(null)
    lineModal.show()
  }

  const handleEditLine = (line) => {
    setActiveLine(line)
    lineModal.show()
  }

  const handleDeleteLine = (lineId) => {
    act(() => variationOrderApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const isDraft = detail?.status === 'draft'

  const { columns: lineColumns, actions: lineActions } = useVoLinesTableConfig({
    onHistory: (line) => handleLineHistory(line),
    onEdit: (line) => handleEditLine(line),
    onDelete: (line) => handleDeleteLine(line.id),
    isDraft,
    can,
  })

  const voTypeChoices = [
    {
 value: 'addition',
label: 'Addition' 
},
    {
 value: 'omission',
label: 'Omission' 
},
    {
 value: 'rate_change',
label: 'Rate Change' 
},
    {
 value: 'extra_item',
label: 'Extra Item' 
},
  ]

  const voTypeLabels = {
    addition: 'Addition',
    omission: 'Omission',
    rate_change: 'Rate Change',
    extra_item: 'Extra Item',
  }

  return (
    <PageAccessGuard featureName="construction-vouchers" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Variation Order Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={variationOrderApi}
              modelName="VariationOrder"
              title={detail ? `VO Details — ${detail.vo_no}` : 'Variation Order Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.contract_no && (
                    <span className="text-muted font-monospace">{detail.contract_no}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=vo${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              onDelete={() => variationOrderApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=vo${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => variationOrderApi.getHistory(id)}
              canUpdate={can.update && detail.status === 'draft'}
              canDelete={can.delete && detail.status === 'draft'}
              enableWorkflow={true}
              onWorkflowSuccess={() => {
                loadDetail(false)
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Variation Order Specifications"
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
                        <DetailsFormField label="VO Type" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={voTypeChoices}
                            value={formData.vo_type}
                            onChange={(e) => handleFormChange('vo_type', e.target.value)}
                            placeholder="Select VO Type"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Value Impact (signed)"
                          type="number"
                          step="0.001"
                          value={formData.contract_value_impact}
                          onChange={(e) => handleFormChange('contract_value_impact', e.target.value)}
                        />
                        <DetailsFormField
                          label="Time Impact (days)"
                          type="number"
                          value={formData.time_impact_days}
                          onChange={(e) => handleFormChange('time_impact_days', e.target.value)}
                        />
                        <DetailsFormField label="Scope Change Request" xl={6} lg={6} sm={12}>
                          <UniversalSearchableDropdown
                            options={options.scope_change_request || []}
                            fetchOptions={fetchers.scope_change_request}
                            value={formData.scope_change_request}
                            onChange={(e) => handleFormChange('scope_change_request', e.target.value)}
                            placeholder="Select scope CR (optional)"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Description"
                          type="textarea"
                          rows={2}
                          value={formData.description}
                          onChange={(e) => handleFormChange('description', e.target.value)}
                        />
                        <DetailsFormField
                          label="Justification"
                          type="textarea"
                          rows={2}
                          value={formData.justification}
                          onChange={(e) => handleFormChange('justification', e.target.value)}
                        />
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="VO Number" value={detail.vo_no} fontMonospace />
                  <DetailsField label="Title" value={detail.title} />
                  <DetailsField label="Contract No" value={detail.contract_no} />
                  <DetailsField label="Project Code" value={detail.project} fontMonospace />
                  <DetailsField label="VO Type" value={voTypeLabels[detail.vo_type] || detail.vo_type_display || detail.vo_type} />
                  <DetailsField
                    label="Value Impact"
                    value={detail.contract_value_impact != null ? formatAmount(detail.contract_value_impact) : '—'}
                    fontMonospace
                    className={n(detail.contract_value_impact) < 0 ? 'text-danger fw-semibold' : 'text-success fw-semibold'}
                  />
                  <DetailsField label="Time Impact" value={detail.time_impact_days != null ? `${detail.time_impact_days} days` : '—'} />
                  <DetailsField label="Revised Contract Value" value={detail.revised_contract_value != null ? formatAmount(detail.revised_contract_value) : '—'} fontMonospace />
                  <DetailsField
                    label="Scope CR"
                    value={
                      detail.scope_change_request ? (
                        <EntityLink
                          type="cr"
                          id={detail.scope_change_request}
                          projectCode={detail.project}
                          label="Scope Change Request"
                        />
                      ) : '—'
                    }
                  />
                  <DetailsField label="Requested By" value={detail.requested_by || '—'} />
                  <DetailsField label="Decided At" value={detail.decided_at ? formatDate(detail.decided_at) : '—'} />
                  <DetailsField label="Description" value={detail.description || '—'} xl={12} />
                  <DetailsField label="Justification" value={detail.justification || '—'} xl={12} />
                </DetailsCard>
              </Col>

              {!isEditing && (
                <>
                  {/* VO Lines section */}
                  <Col xs={12}>
                    <SmartTableSection
                      label="VO Lines"
                      titleIcon="solar:list-broken"
                      data={lines}
                      columns={lineColumns}
                      actions={lineActions}
                      can={can}
                      company={detail?.company}
                      showSerial={true}
                      emptyText="No lines recorded."
                      pagination={linePagination}
                      pageSize={linePageSize}
                      onPageSizeChange={(size) => {
                        setLinePageSize(size)
                        setLinePage(1)
                      }}
                      onPageChange={(page) => {
                        setLinePage(page)
                      }}
                      headerActions={
                        <div className="d-flex gap-2 align-items-center">
                          {isDraft && can.update && (
                            <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={handleAddLine}>
                              Add Line
                            </AppButton>
                          )}
                          <ModelHistoryButton
                            show={can.auditViewModel}
                            onClick={lineModelHistoryModal.show}
                          />
                        </div>
                      }
                    />
                  </Col>

                  {/* Signatories Section */}
                  {detail.signatory_details && Object.keys(detail.signatory_details).length > 0 && (
                    <Col xs={12}>
                      <SignatoryCard
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="VariationOrder"
                        status={detail.status}
                        uiPermissions={can}
                        onActionSuccess={() => {
                          loadDetail(false)
                          setRefreshKey((k) => k + 1)
                        }}
                      />
                    </Col>
                  )}
                </>
              )}
            </Row>

            <VoLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              voId={detail.id}
              project={detail.project}
              companyId={detail.company}
              line={activeLine}
              onSaved={() => {
                loadDetail(false)
                loadLines()
              }}
            />

            <RecordHistoryModal
              show={lineHistoryModal.open}
              onHide={lineHistoryModal.hide}
              fetchData={() => variationOrderApi.getLineHistory(activeLine?.id)}
              modelName="VO Line"
            />

            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() => variationOrderApi.getLineModelHistory({ variation_order: detail.id })}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

