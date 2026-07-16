'use client'

import { useCallback, useEffect, useState } from 'react'
import { Form, Row, Col } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import EntityLink from '@/components/planning/EntityLink'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

import { dprApi } from '../../_features/site/utils/siteApi'
import DprLineModal from '../../_features/site/dpr/modals/DprLineModal'
import useDprLinesTableConfig from '../../_features/site/dpr/hooks/useDprLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function DailyProgressDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('site-daily-progress', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'approve',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)

  // Weather choices resolved from backend utils
  const [weatherChoices, setWeatherChoices] = useState([])

  // Local Line pagination states (client-side paginated because lines are returned nested in get detail)
  const [linePage, setLinePage] = useState(1)
  const [linePageSize, setLinePageSize] = useState(20)

  // Edit states
  const [isEditing, setIsEditing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    location_ref: '',
    weather: 'clear',
    weather_lost_hours: '',
    summary: '',
    issues: '',
  })

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)

  // Fetch weather choices when companyId is available
  useEffect(() => {
    if (!detail?.company) return
    dprApi.getUtils({
 company_id: detail.company,
static: 'true' 
})
      .then((data) => {
        const weatherData = data?.weather_choice || {}
        setWeatherChoices(
          Object.entries(weatherData).map(([k, v]) => ({
            value: k,
            label: v
          }))
        )
      })
      .catch((err) => {
        console.error('Failed to load weather choices', err)
      })
  }, [detail?.company])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await dprApi.get(id)
      const data = res?.data || res
      setDetail(data)
      setLines(data.lines || [])

      setFormData({
        location_ref: data.location_ref || '',
        weather: data.weather || 'clear',
        weather_lost_hours: data.weather_lost_hours != null ? Number(data.weather_lost_hours).toFixed(3) : '0.000',
        summary: data.summary || '',
        issues: data.issues || '',
      })
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load daily progress report details.', 'danger')
      }
    } finally {
      if (showLoading) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail])

  const handleFormChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  const handleCancelEdit = () => {
    if (detail) {
      setFormData({
        location_ref: detail.location_ref || '',
        weather: detail.weather || 'clear',
        weather_lost_hours: detail.weather_lost_hours != null ? Number(detail.weather_lost_hours).toFixed(3) : '0.000',
        summary: detail.summary || '',
        issues: detail.issues || '',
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
        location_ref: formData.location_ref || '',
        weather: formData.weather,
        weather_lost_hours: formData.weather_lost_hours ? Number(formData.weather_lost_hours).toFixed(3) : '0.000',
        summary: formData.summary || '',
        issues: formData.issues || '',
      }
      await dprApi.update(id, body)
      showToast('Daily progress report updated.', 'success')
      setIsEditing(false)
      await loadDetail(false)
    } catch (err) {
      showToast(err.message || 'Failed to update Daily progress report.', 'danger')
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
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleApproveDpr = async () => {
    setShowApproveConfirm(false)
    await act(() => dprApi.approve(id), 'Daily progress report approved.')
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
    act(() => dprApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const isDraft = detail?.status === 'draft'
  const isApproved = detail?.status === 'approved'

  const { columns: lineColumns, actions: lineActions } = useDprLinesTableConfig({
    onHistory: handleLineHistory,
    onEdit: handleEditLine,
    onDelete: (line) => handleDeleteLine(line.id),
    isDraft,
    can,
  })

  // Client-side pagination of nested lines
  const totalRecords = lines.length
  const totalPages = Math.max(1, Math.ceil(totalRecords / linePageSize))
  const paginatedLines = lines.slice((linePage - 1) * linePageSize, linePage * linePageSize)

  const linePagination = {
    currentPage: linePage,
    totalPage: totalPages,
    totalRecords: totalRecords,
  }

  const showApproveButton = (detail?.status === 'submitted' || detail?.status === 'draft') && can.approve
  const postActions = showApproveButton ? (
    <AppButton
      variant="soft-success"
      size="sm"
      icon="solar:check-circle-broken"
      onClick={() => setShowApproveConfirm(true)}
      loading={acting}
    >
      Approve
    </AppButton>
  ) : null

  return (
    <PageAccessGuard featureName="site-daily-progress" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="DPR Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={dprApi}
              modelName="DailyProgressReport"
              title={detail.report_date ? `DPR Details — ${formatDate(detail.report_date)}` : 'Daily Progress Report Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  <span className="text-muted font-monospace">{detail.project_code}</span>
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=site&subtab=dpr${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              submitting={submitting}
              onSubmitEdit={handleSubmitEdit}
              onCancelEdit={handleCancelEdit}
              onDelete={() => dprApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=site&subtab=dpr${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => dprApi.getHistory(id)}
              canUpdate={can.update && !isApproved}
              canDelete={can.delete && !isApproved}
              enableWorkflow={true}
              onWorkflowSuccess={() => {
                loadDetail(false)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
              postActions={postActions}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Daily progress report Specifications"
                  isEditing={isEditing}
                  editContent={
                    <Form onSubmit={handleSubmitEdit}>
                      <Row className="g-3">
                        <DetailsFormField label="Location / Reference">
                          <Form.Control
                            value={formData.location_ref}
                            onChange={(e) => handleFormChange('location_ref', e.target.value)}
                            placeholder="e.g. Block A, Zone 2"
                          />
                        </DetailsFormField>
                        <DetailsFormField label="Weather">
                          <UniversalSearchableDropdown
                            options={weatherChoices}
                            value={formData.weather}
                            onChange={(e) => handleFormChange('weather', e.target.value)}
                            placeholder="Select weather"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                          />
                        </DetailsFormField>
                        <DetailsFormField label="Lost Hours">
                          <Form.Control
                            type="number"
                            step="0.001"
                            value={formData.weather_lost_hours}
                            onChange={(e) => handleFormChange('weather_lost_hours', e.target.value)}
                            placeholder="0.000"
                          />
                        </DetailsFormField>
                        <DetailsFormField label="Summary" xl={12}>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.summary}
                            onChange={(e) => handleFormChange('summary', e.target.value)}
                            placeholder="Enter summary of work done today..."
                          />
                        </DetailsFormField>
                        <DetailsFormField label="Issues / Delays" xl={12}>
                          <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.issues}
                            onChange={(e) => handleFormChange('issues', e.target.value)}
                            placeholder="Enter any issues or delays encountered..."
                          />
                        </DetailsFormField>
                      </Row>
                    </Form>
                  }
                >
                  <DetailsField label="Report Date" value={formatDate(detail.report_date)} />
                  <DetailsField label="Project Code" value={detail.project_code} fontMonospace />
                  <DetailsField label="Location Reference" value={detail.location_ref || '—'} />
                  <DetailsField label="Weather" value={detail.weather_display || detail.weather} />
                  <DetailsField label="Lost Hours" value={detail.weather_lost_hours != null ? Number(detail.weather_lost_hours).toFixed(3) : '—'} fontMonospace />
                  <DetailsField
                    label="Delay Event"
                    value={
                      detail.delay_event_ref ? (
                        <EntityLink
                          type="delay"
                          id={detail.delay_event_ref}
                          projectCode={detail.project_code}
                          label="Weather Delay Event"
                        />
                      ) : '—'
                    }
                  />
                  <DetailsField label="Prepared By" value={detail.prepared_by || '—'} />
                  <DetailsField label="Summary" value={detail.summary || '—'} xl={12} />
                  <DetailsField label="Issues / Delays" value={detail.issues || '—'} xl={12} />
                </DetailsCard>
              </Col>

              {!isEditing && (
                <>
                  <Col xs={12}>
                    <SmartTableSection
                      label="DPR Line Items"
                      titleIcon="solar:list-broken"
                      data={paginatedLines}
                      columns={lineColumns}
                      actions={lineActions}
                      can={can}
                      company={detail.company}
                      showSerial={true}
                      emptyText="No line items recorded."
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
                        isDraft && can.create && (
                          <AppButton
                            variant="primary"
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

            <DprLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              dprId={id}
              project={detail.project_code}
              companyId={detail.company}
              line={activeLine}
              onSaved={loadDetail}
            />

            {lineHistoryModal.open && activeLine && (
              <RecordHistoryModal
                show={lineHistoryModal.open}
                onHide={lineHistoryModal.hide}
                fetchData={() => dprApi.getLineHistory(activeLine.id)}
                modelName={`DPR Line: ${activeLine.id}`}
              />
            )}

            {showApproveConfirm && (
              <ActionConfirmModal
                show={showApproveConfirm}
                onHide={() => setShowApproveConfirm(false)}
                onConfirm={handleApproveDpr}
                actionName="Approve"
                variant="success"
                message="Are you sure you want to approve this Daily Progress Report?"
                icon="solar:check-circle-broken"
                submitting={acting}
              />
            )}
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
