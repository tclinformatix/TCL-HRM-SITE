'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Modal, Row, Col, Spinner } from 'react-bootstrap'
import DetailsCard, { DetailsField } from '@/components/details/DetailsCard'
import StatusBadge from '@/components/ui/StatusBadge'
import AppButton from '@/components/ui/AppButton'
import SmartTableSection from '@/components/table/SmartTableSection'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { workOrderApi } from '../../../../utils/constructionApi'
import EditWorkOrderModal from './EditWorkOrderModal'
import WorkOrderLineModal from './WorkOrderLineModal'
import useWorkOrderLinesTableConfig from '../hooks/useWorkOrderLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'

export default function ViewWorkOrderModal({ show, onHide, workOrderId, onSaved }) {
  const { loading: permissionsLoading, can } = useModulePermissions('subcontract-work-orders')

  const [detail, setDetail] = useState(null)
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [acting, setActing] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // Line pagination states (local to modal to avoid URL pollution)
  const [linePage, setLinePage] = useState(1)
  const [linePageSize, setLinePageSize] = useState(20)
  const [linePagination, setLinePagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalRecords: 0,
  })

  // Edit states
  const [editModalOpen, setEditModalOpen] = useState(false)

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()
  const issueConfirmModal = useModal()
  const mainHistoryModal = useModal()

  const loadLines = useCallback(async (page = linePage, size = linePageSize) => {
    if (!workOrderId) return
    try {
      const linesData = await workOrderApi.fetchLines(workOrderId, {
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
  }, [workOrderId, linePage, linePageSize])

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!workOrderId) return
    if (showLoading === true) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await workOrderApi.get(workOrderId)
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
  }, [workOrderId])

  useEffect(() => {
    if (show && workOrderId) {
      loadDetail(true)
      setLinePage(1)
      loadLines(1, linePageSize)
    } else {
      setDetail(null)
      setLines([])
    }
  }, [show, workOrderId, refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await loadDetail(false)
      setRefreshKey((k) => k + 1)
      if (onSaved) onSaved()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  const handleIssue = () => {
    act(() => workOrderApi.issue(workOrderId), 'Work order issued successfully.')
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

  const handleDeleteWO = async () => {
    if (!workOrderId) return
    setActing(true)
    try {
      await workOrderApi.remove(workOrderId)
      showToast('Work order removed.', 'success')
      if (onSaved) onSaved()
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to delete work order.', 'danger')
    } finally {
      setActing(false)
    }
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
    <Modal show={show} onHide={onHide} size="xl" centered scrollable className="view-modal">
      <Modal.Header closeButton className="border-bottom-0 pb-0">
        <Modal.Title className="w-100">
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
            <div>
              <span className="fs-5 fw-semibold text-dark">
                {detail ? `Work Order — ${detail.wo_no || '#' + detail.id}` : 'Work Order Details'}
              </span>
              {detail && (
                <div className="d-flex align-items-center gap-2 mt-1 fs-13">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  {detail.project && (
                    <span className="text-muted font-monospace">{detail.project}</span>
                  )}
                </div>
              )}
            </div>
            {detail && !loading && (
              <div className="d-flex align-items-center gap-2 pe-3">
                {canEdit && (
                  <AppButton
                    variant="soft-secondary"
                    size="sm"
                    icon="solar:pen-broken"
                    onClick={() => setEditModalOpen(true)}
                  >
                    Edit
                  </AppButton>
                )}
                {canIssue && (
                  <AppButton
                    variant="soft-success"
                    size="sm"
                    icon="solar:plain-broken"
                    loading={acting}
                    onClick={issueConfirmModal.show}
                  >
                    Issue
                  </AppButton>
                )}
                {canDelete && (
                  <AppButton
                    variant="soft-danger"
                    size="sm"
                    icon="solar:trash-bin-trash-broken"
                    loading={acting}
                    onClick={handleDeleteWO}
                  >
                    Delete
                  </AppButton>
                )}
                {can.auditView && (
                  <AppButton
                    variant="soft-dark"
                    size="sm"
                    icon="solar:history-broken"
                    onClick={mainHistoryModal.show}
                  >
                    History
                  </AppButton>
                )}
              </div>
            )}
          </div>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="pt-3">
        {loading || permissionsLoading ? (
          <div className="d-flex justify-content-center align-items-center py-5">
            <Spinner animation="border" variant="primary" role="status" className="me-2" />
            <span>Loading Details...</span>
          </div>
        ) : apiError ? (
          <div className="text-center py-5 text-danger">
            <h5>Failed to load details</h5>
            <p className="text-muted mb-0">{apiError.message || 'An error occurred.'}</p>
          </div>
        ) : detail ? (
          <Row className="gy-3 gx-3">
            <Col xs={12}>
              <DetailsCard title="Specifications" collapsible={false}>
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
                  loadLines(1, size)
                }}
                onPageChange={(page) => {
                  setLinePage(page)
                  loadLines(page, linePageSize)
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
        ) : null}
      </Modal.Body>

      {detail && (
        <>
          <EditWorkOrderModal
            show={editModalOpen}
            onHide={() => setEditModalOpen(false)}
            detail={detail}
            onSaved={() => {
              loadDetail(false)
              setRefreshKey((k) => k + 1)
              if (onSaved) onSaved()
            }}
          />

          <WorkOrderLineModal
            show={lineModal.open}
            onHide={lineModal.hide}
            workOrderId={workOrderId}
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
                work_order: workOrderId,
                work_order_id: workOrderId,
              }) ||
              workOrderApi.fetchLines(workOrderId, {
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

          <RecordHistoryModal
            show={mainHistoryModal.open}
            onHide={mainHistoryModal.hide}
            fetchData={() => workOrderApi.getHistory(workOrderId)}
            title={`Work Order History — ${detail.wo_no || detail.id}`}
          />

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
    </Modal>
  )
}
