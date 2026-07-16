'use client'

import { useCallback, useEffect, useState } from 'react'
import { Row, Col } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { workOrderApi } from '../../utils/constructionApi'
import EditWorkOrderModal from '../../_features/subcontracts/work_orders/modals/EditWorkOrderModal'
import WorkOrderLineModal from '../../_features/subcontracts/work_orders/modals/WorkOrderLineModal'
import useWorkOrderLinesTableConfig from '../../_features/subcontracts/work_orders/hooks/useWorkOrderLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function WorkOrderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-work-orders')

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
  const [editModalOpen, setEditModalOpen] = useState(false)

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()
  const issueConfirmModal = useModal()

  const loadLines = useCallback(async (page = linePage, size = linePageSize) => {
    if (!id) return
    try {
      const linesData = await workOrderApi.fetchLines(id, {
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
      showToast(err.message || 'Failed to load work order lines.', 'danger')
    }
  }, [id, linePage, linePageSize])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await workOrderApi.get(id)
      const data = res?.data || res
      setDetail(data)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load work order details.', 'danger')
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

  const handleIssue = () => {
    act(() => workOrderApi.issue(id), 'Work order issued successfully.')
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
    act(() => workOrderApi.deleteLine(lineId), 'Line removed.')
  }

  const handleLineHistory = (line) => {
    setActiveLine(line)
    lineHistoryModal.show()
  }

  const canEdit = can.update && (detail?.can_edit ?? (detail?.status === 'draft'))
  const canDelete = can.delete && (detail?.can_delete ?? (detail?.status === 'draft'))
  const canIssue = can.update && (detail?.can_issue ?? (detail?.status === 'draft'))

  const { columns: lineColumns, actions: lineActions } = useWorkOrderLinesTableConfig({
    onHistory: (line) => handleLineHistory(line),
    onEdit: (line) => handleEditLine(line),
    onDelete: (line) => handleDeleteLine(line.id),
    canEdit,
    can,
  })

  return (
    <PageAccessGuard featureName="construction-subcontracts" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Work Order Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={workOrderApi}
              modelName="WorkOrder"
              title={detail ? `Work Order Details — ${detail.wo_no || '#' + detail.id}` : 'Work Order Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.project && (
                    <span className="text-muted font-monospace">{detail.project}</span>
                  )}
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=subcontracts&sub_tab=work_orders${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={false}
              setIsEditing={() => setEditModalOpen(true)}
              onDelete={() => workOrderApi.remove(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=subcontracts&sub_tab=work_orders${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => workOrderApi.getHistory(id)}
              canUpdate={canEdit}
              canDelete={canDelete}
              enableWorkflow={false}
              extraActions={
                canIssue && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:plain-broken"
                    loading={acting}
                    onClick={issueConfirmModal.show}
                  >
                    Issue Work Order
                  </AppButton>
                )
              }
              actions={['edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              <Col xs={12}>
                <DetailsCard title="Work Order Specifications">
                  <DetailsField label="Work Order Number" value={detail.wo_no} fontMonospace />
                  <DetailsField label="Project Code" value={detail.project_code || detail.project} fontMonospace />
                  <DetailsField label="Issued To Type" value={detail.issued_to_type === 'own_team' ? 'Own Team' : 'Subcontractor'} />
                  {detail.issued_to_type === 'own_team' ? (
                    <DetailsField
                      label="Team"
                      value={
                        detail.team?.code
                          ? `${detail.team.name} (${detail.team.code})`
                          : detail.team?.name || detail.team || '—'
                      }
                    />
                  ) : (
                    <DetailsField
                      label="Subcontractor"
                      value={
                        detail.subcontractor?.code
                          ? `${detail.subcontractor.supplier_name} (${detail.subcontractor.code})`
                          : detail.subcontractor?.supplier_name || detail.subcontractor || '—'
                      }
                    />
                  )}
                  <DetailsField
                    label="Value"
                    value={detail.value != null ? `${formatAmount(detail.value)}` : '—'}
                    fontMonospace
                    className="fw-semibold text-primary"
                  />
                  <DetailsField label="Start Date" value={detail.start_date ? formatDate(detail.start_date) : '—'} />
                  <DetailsField label="Due Date" value={detail.due_date ? formatDate(detail.due_date) : '—'} />
                  <DetailsField
                    label="Linked Package"
                    value={
                      detail.package_detail
                        ? `${detail.package_detail.title} (${detail.package_detail.package_no})`
                        : detail.package || '—'
                    }
                  />
                  <DetailsField
                    label="Linked Task"
                    value={
                      detail.schedule_task_detail
                        ? `${detail.schedule_task_detail.wbs_code} - ${detail.schedule_task_detail.task_name}`
                        : detail.schedule_task || '—'
                    }
                  />
                  {detail.scope_description && (
                    <Col xs={12} className="mt-2">
                      <div className="text-muted fs-12 mb-1">Scope Description</div>
                      <div className="p-2 bg-light rounded text-secondary fs-13" style={{ whiteSpace: 'pre-wrap' }}>
                        {detail.scope_description}
                      </div>
                    </Col>
                  )}
                </DetailsCard>
              </Col>

              {/* BOQ Lines Section */}
              <Col xs={12}>
                <SmartTableSection
                  label="Work Order Items"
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
                    <div className="d-flex align-items-center gap-2">
                      {canEdit && (
                        <AppButton
                          variant="soft-primary"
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

            <EditWorkOrderModal
              show={editModalOpen}
              onHide={() => setEditModalOpen(false)}
              detail={detail}
              onSaved={() => {
                loadDetail(false)
                setRefreshKey((k) => k + 1)
              }}
            />

            <WorkOrderLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              workOrderId={id}
              project={detail.project_code || detail.project}
              companyId={detail.company}
              line={activeLine}
              onSaved={() => {
                loadLines(linePage, linePageSize)
                loadDetail(false)
              }}
            />

            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() =>
                workOrderApi.getLineModelHistory?.({
                  work_order: id,
                  work_order_id: id,
                }) ||
                workOrderApi.fetchLines(id, {
                  model_history: true,
                })
              }
              modelName="Work Order Lines"
            />

            {activeLine && (
              <RecordHistoryModal
                show={lineHistoryModal.open}
                onHide={lineHistoryModal.hide}
                fetchData={() => workOrderApi.getLineHistory(activeLine.id)}
                title={`Line History — ${activeLine.description}`}
              />
            )}

            <ActionConfirmModal
              show={issueConfirmModal.open}
              onHide={issueConfirmModal.hide}
              onConfirm={() => {
                issueConfirmModal.hide()
                handleIssue()
              }}
              title="Issue Work Order"
              message="Are you sure you want to issue this work order? Once issued, it will lock work order specifications and become active for site execution/measurements."
              actionName="Issue Work Order"
              variant="success"
              icon="solar:plain-broken"
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
