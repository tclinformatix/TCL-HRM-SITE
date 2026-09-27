'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useParams, useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import EntityLink from '@/components/planning/EntityLink'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import DprModal from '../../_features/site/dpr/modals/DprModal'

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

  const { loading: permissionsLoading, can } = useModulePermissions('construction-site', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)

  const editDprModal = useModal()

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()
  const [showApproveConfirm, setShowApproveConfirm] = useState(false)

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

      // Done loading detail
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

  // Hook handles auto-loading of lines

  // Editing and form handlers are managed inside DprModal

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadDetail(false)
      await loadLines()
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

  const {
    columns: lineColumns,
    actions: lineActions,
    lines,
    pagination: linePagination,
    loadLines,
    linePageSize,
  } = useDprLinesTableConfig({
    dprId: id,
    isDraft,
    can,
    onEdit: handleEditLine,
    onDelete: (line) => handleDeleteLine(line.id),
    onHistory: handleLineHistory,
  })

  // Server-side pagination is loaded directly from the API

  const showApproveButton = can.approve && detail?.can_approve
  const approveButton = showApproveButton ? (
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
    <PageAccessGuard featureName='construction-site' requiredAction="view">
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
              isEditing={false}
              setIsEditing={() => editDprModal.show()}
              onDelete={() => dprApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=site&subtab=dpr${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => dprApi.getHistory(id)}
              canUpdate={can.update && detail.can_edit}
              canDelete={can.delete && detail.can_delete}
              enableWorkflow={true}
              canSubmit={can.update}
              onWorkflowSuccess={() => {
                loadDetail(false)
              }}
              actions={['submit', 'edit', 'delete', 'history']}
              extraActions={approveButton}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard
                  title="Daily progress report Specifications"
                  isEditing={false}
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


                  <Col xs={12}>
                    <SmartTableSection
                      label="DPR Line Items"
                      titleIcon="solar:list-broken"
                      data={lines}
                      columns={lineColumns}
                      actions={lineActions}
                      can={can}
                      company={detail.company}
                      showSerial={true}
                      emptyText="No line items recorded."
                      pagination={linePagination}
                      pageSize={linePageSize}
                      searchActions={
                        <div className="d-flex gap-2 align-items-center">
                          {isDraft && can.create && (
                            <AppButton
                              variant="primary"
                              size="sm"
                              icon="solar:add-circle-broken"
                              onClick={handleAddLine}
                            >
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

            </Row>

            {lineModal.open && (
              <DprLineModal
                show={lineModal.open}
                onHide={lineModal.hide}
                dprId={id}
                project={detail.project_code}
                companyId={detail.company}
                line={activeLine}
                onSaved={async () => {
                  await loadDetail(false)
                  await loadLines()
                }}
              />
            )}

            {editDprModal.open && (
              <DprModal
                show={editDprModal.open}
                onHide={editDprModal.hide}
                companyId={detail.company}
                record={detail}
                onSaved={async () => {
                  await loadDetail(false)
                }}
              />
            )}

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

            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() => dprApi.getLineModelHistory({ daily_progress_report: detail.id })}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
