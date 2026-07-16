'use client'

import { useCallback, useEffect, useState } from 'react'
import { Form, Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LookupSelect from '../../components/LookupSelect'

import { subcontractPackageApi, lookupApi } from '../../utils/constructionApi'
import PackageLineModal from '../../_features/subcontracts/packages/modals/PackageLineModal'
import usePackageLinesTableConfig from '../../_features/subcontracts/packages/hooks/usePackageLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount, ceilTo3Decimals } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'

export default function SubcontractPackageDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-packages')

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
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
    execution_mode: 'subcontract',
    subcontractor: '',
    package_value: '',
    currency: '',
    retention_pct: '',
    advance_pct: '',
    advance_recovery_pct: '',
    is_back_to_back: false,
  })

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const awardConfirmModal = useModal()

  const loadLines = useCallback(async (page = linePage, size = linePageSize) => {
    if (!id) return
    try {
      const linesData = await subcontractPackageApi.fetchLines(id, {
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
      showToast(err.message || 'Failed to load package BOQ lines.', 'danger')
    }
  }, [id, linePage, linePageSize])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await subcontractPackageApi.get(id)
      const data = res?.data || res
      setDetail(data)

      setFormData({
        title: data.title || '',
        execution_mode: data.execution_mode || 'subcontract',
        subcontractor: data.subcontractor || '',
        package_value: data.package_value != null ? ceilTo3Decimals(data.package_value).toFixed(3) : '',
        currency: data.currency || '',
        retention_pct: data.retention_pct != null ? Number(data.retention_pct).toFixed(2) : '',
        advance_pct: data.advance_pct != null ? Number(data.advance_pct).toFixed(2) : '',
        advance_recovery_pct: data.advance_recovery_pct != null ? Number(data.advance_recovery_pct).toFixed(2) : '',
        is_back_to_back: !!data.is_back_to_back,
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load subcontract package details.', 'danger')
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
  } = useDependencyDropdowns(subcontractPackageApi.getUtils, {
    company: {
      value: detail?.company || '',
      queryParamKey: 'company_id',
    },
    currency: {
      dependsOn: 'company',
      apiKey: 'currency',
      queryParamKey: 'company_id',
      valueKey: 'id',
      labelKey: (item) => `${item.currency_name} (${item.currency_code})`,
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
        execution_mode: detail.execution_mode || 'subcontract',
        subcontractor: detail.subcontractor || '',
        package_value: detail.package_value != null ? ceilTo3Decimals(detail.package_value).toFixed(3) : '',
        currency: detail.currency || '',
        retention_pct: detail.retention_pct != null ? Number(detail.retention_pct).toFixed(2) : '',
        advance_pct: detail.advance_pct != null ? Number(detail.advance_pct).toFixed(2) : '',
        advance_recovery_pct: detail.advance_recovery_pct != null ? Number(detail.advance_recovery_pct).toFixed(2) : '',
        is_back_to_back: !!detail.is_back_to_back,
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
    const isSubcontract = formData.execution_mode === 'subcontract'
    if (isSubcontract && !formData.subcontractor) {
      showToast('Subcontractor is required for Subcontract mode.', 'warning')
      return
    }

    setSubmitting(true)
    try {
      const body = {
        project: detail.project,
        title: formData.title,
        execution_mode: formData.execution_mode,
        subcontractor: isSubcontract ? formData.subcontractor : null,
        package_value: formData.package_value ? ceilTo3Decimals(formData.package_value).toFixed(3) : '0.000',
        currency: formData.currency || null,
        retention_pct: formData.retention_pct ? Number(formData.retention_pct) : 0,
        advance_pct: formData.advance_pct ? Number(formData.advance_pct) : 0,
        advance_recovery_pct: formData.advance_recovery_pct ? Number(formData.advance_recovery_pct) : 0,
        is_back_to_back: !!formData.is_back_to_back,
      }
      await subcontractPackageApi.update(id, body)
      showToast('Subcontract package updated successfully.', 'success')
      setIsEditing(false)
      await loadDetail(false)
      setRefreshKey((k) => k + 1)
    } catch (err) {
      showToast(err.message || 'Failed to update subcontract package.', 'danger')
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

  const handleAward = () => {
    act(() => subcontractPackageApi.award(id), 'Package awarded — committed cost recorded.')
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
    act(() => subcontractPackageApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const canEdit = can.update && !!detail?.can_edit
  const canDelete = can.delete && !!detail?.can_delete
  const canAward = can.update && !!detail?.can_award

  const { columns: lineColumns, actions: lineActions } = usePackageLinesTableConfig({
    onHistory: (line) => handleLineHistory(line),
    onEdit: (line) => handleEditLine(line),
    onDelete: (line) => handleDeleteLine(line.id),
    canEdit,
    can,
  })

  const executionModeChoices = [
    {
      value: 'subcontract',
      label: 'Subcontract',
    },
    {
      value: 'self',
      label: 'Self-execution',
    },
  ]

  const executionModeLabels = {
    subcontract: 'Subcontract',
    self: 'Self-execution',
  }

  return (
    <PageAccessGuard featureName="construction-subcontracts" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Subcontract Package Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={subcontractPackageApi}
              modelName="SubcontractPackage"
              title={detail ? `Package Details — ${detail.package_no}` : 'Subcontract Package Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.project_code && (
                    <span className="text-muted font-monospace">{detail.project_code}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=subcontracts&sub_tab=packages${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              onDelete={() => subcontractPackageApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=subcontracts&sub_tab=packages${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => subcontractPackageApi.getHistory(id)}
              canUpdate={canEdit}
              canDelete={canDelete}
              enableWorkflow={false}
              extraActions={
                canAward && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:medal-star-broken"
                    loading={acting}
                    onClick={awardConfirmModal.show}
                  >
                    Award Package
                  </AppButton>
                )
              }
              actions={['edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Package Specifications"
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
                        <DetailsFormField label="Execution Mode" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={executionModeChoices}
                            value={formData.execution_mode}
                            onChange={(e) => handleFormChange('execution_mode', e.target.value)}
                            placeholder="Select Mode"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        {formData.execution_mode === 'subcontract' && (
                          <Col xl={3} lg={4} sm={6}>
                            <LookupSelect
                              label="Subcontractor"
                              required
                              fetcher={detail?.company ? () => lookupApi.subcontractors(detail.company) : null}
                              fetchKey={`sc-${detail?.company}`}
                              value={formData.subcontractor}
                              onChange={(v) => handleFormChange('subcontractor', v)}
                              placeholder="Select subcontractor"
                            />
                          </Col>
                        )}
                        <DetailsFormField
                          label="Package Value"
                          type="number"
                          step="0.001"
                          value={formData.package_value}
                          onChange={(e) => handleFormChange('package_value', e.target.value)}
                        />
                        <DetailsFormField label="Currency" xl={3} lg={4} sm={6}>
                          <UniversalSearchableDropdown
                            options={options.currency || []}
                            value={formData.currency}
                            onChange={(e) => handleFormChange('currency', e.target.value)}
                            placeholder="Select Currency"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField
                          label="Retention %"
                          type="number"
                          step="0.01"
                          value={formData.retention_pct}
                          onChange={(e) => handleFormChange('retention_pct', e.target.value)}
                        />
                        <DetailsFormField
                          label="Advance %"
                          type="number"
                          step="0.01"
                          value={formData.advance_pct}
                          onChange={(e) => handleFormChange('advance_pct', e.target.value)}
                        />
                        <DetailsFormField
                          label="Adv. Recovery %"
                          type="number"
                          step="0.01"
                          value={formData.advance_recovery_pct}
                          onChange={(e) => handleFormChange('advance_recovery_pct', e.target.value)}
                        />
                        <Col xl={12}>
                          <Form.Check
                            type="checkbox"
                            label="Back-to-back package"
                            checked={!!formData.is_back_to_back}
                            onChange={(e) => handleFormChange('is_back_to_back', e.target.checked)}
                          />
                        </Col>
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="Package Number" value={detail.package_no} fontMonospace />
                  <DetailsField label="Title" value={detail.title} />
                  <DetailsField label="Project Code" value={detail.project_code} fontMonospace />
                  <DetailsField label="Execution Mode" value={executionModeLabels[detail.execution_mode] || detail.execution_mode_display || detail.execution_mode} />
                  {detail.execution_mode === 'subcontract' && (
                    <DetailsField label="Subcontractor" value={detail.subcontractor_code || detail.subcontractor || '—'} />
                  )}
                  <DetailsField
                    label="Value"
                    value={detail.package_value != null ? `${formatAmount(detail.package_value)} ${detail.currency_code || ''}` : '—'}
                    fontMonospace
                    className="fw-semibold text-primary"
                  />
                  <DetailsField label="Retention %" value={detail.retention_pct != null ? `${detail.retention_pct}%` : '—'} />
                  <DetailsField label="Advance %" value={detail.advance_pct != null ? `${detail.advance_pct}%` : '—'} />
                  <DetailsField label="Adv. Recovery %" value={detail.advance_recovery_pct != null ? `${detail.advance_recovery_pct}%` : '—'} />
                  <DetailsField label="Back to Back" value={detail.is_back_to_back ? 'Yes' : 'No'} />
                  <DetailsField label="Awarded At" value={detail.awarded_at ? formatDate(detail.awarded_at) : '—'} />
                </DetailsCard>
              </Col>

              {!isEditing && (
                <>
                  {/* BOQ Lines Section */}
                  <Col xs={12}>
                    <SmartTableSection
                      label="BOQ Lines"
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
                        canEdit && (
                          <AppButton
                            variant="soft-primary"
                            size="sm"
                            icon="solar:add-circle-broken"
                            onClick={handleAddLine}
                          >
                            Add Line
                          </AppButton>
                        )
                      }
                    />
                  </Col>
                </>
              )}
            </Row>

            <PackageLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              packageId={id}
              project={detail.project_code}
              companyId={detail.company}
              line={activeLine}
              onSaved={() => {
                loadLines(linePage, linePageSize)
                loadDetail(false)
              }}
            />

            {activeLine && (
              <RecordHistoryModal
                show={lineHistoryModal.open}
                onHide={lineHistoryModal.hide}
                fetchData={() => subcontractPackageApi.getLineHistory(activeLine.id)}
                title={`Line History — ${activeLine.description}`}
              />
            )}

            <ActionConfirmModal
              show={awardConfirmModal.open}
              onHide={awardConfirmModal.hide}
              onConfirm={() => {
                awardConfirmModal.hide()
                handleAward()
              }}
              title="Award Subcontract Package"
              message="Are you sure you want to award this subcontract package? This records committed costs in the WIP report and cannot be undone."
              actionName="Award Package"
              variant="success"
              icon="solar:medal-star-broken"
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
