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
import GLPreviewPanel from '@/components/planning/GLPreviewPanel'
import SignatoryApprovalButton from '@/components/signatory/SignatoryApprovalButton'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'

import { wipApi } from '../../utils/wipApi'
import EditReliefModal from '../../_features/wip/relief/modals/EditReliefModal'
import ReliefLineModal from '../../_features/wip/relief/modals/ReliefLineModal'
import useReliefLinesTableConfig from '../../_features/wip/relief/hooks/useReliefLinesTableConfig'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'

const n = (v) => Number(v) || 0

export default function WipReliefDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id

  const { loading: permissionsLoading, can } = useModulePermissions('wip-relief', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
    'approve',
    'reverse',
    'audit-view',
    'audit-view-model',
  ])

  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Edit Modal State
  const editModal = useModal()

  // Selected line for editing or history
  const [activeLine, setActiveLine] = useState(null)
  const lineModal = useModal()
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  // Deletion confirm states
  const deleteConfirmModal = useModal()
  const [lineToDelete, setLineToDelete] = useState(null)
  const [deletingLine, setDeletingLine] = useState(false)

  const loadDetail = useCallback(async (showLoading = true) => {
    if (!id) return
    if (showLoading) {
      setLoading(true)
    }
    setApiError(null)
    try {
      const res = await wipApi.getRelief(id)
      const data = res?.data || res
      setDetail(data)
    } catch (err) {
      if (err.status === 404 || err.status === 500) {
        setApiError(err)
      } else {
        showToast(err.message || 'Failed to load relief document details.', 'danger')
      }
    } finally {
      if (showLoading) {
        setLoading(false)
      }
    }
  }, [id])

  useEffect(() => {
    loadDetail()
  }, [loadDetail, refreshKey])

  const handleAddLine = () => {
    setActiveLine(null)
    lineModal.show()
  }

  const handleEditLine = (line) => {
    setActiveLine(line)
    lineModal.show()
  }

  const handleDeleteLine = (line) => {
    setLineToDelete(line)
    deleteConfirmModal.show()
  }

  const handleConfirmDeleteLine = async () => {
    if (!lineToDelete) return
    setDeletingLine(true)
    try {
      await wipApi.deleteReliefLine(lineToDelete.id)
      showToast('Line removed.', 'success')
      deleteConfirmModal.hide()
      setLineToDelete(null)
      loadLines()
      await loadDetail(false)
    } catch (err) {
      showToast(err.message || 'Failed to delete line.', 'danger')
    } finally {
      setDeletingLine(false)
    }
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
  } = useReliefLinesTableConfig({
    reliefId: id,
    isDraft,
    can,
    onEdit: handleEditLine,
    onDelete: handleDeleteLine,
    onHistory: handleLineHistory,
  })





  return (
    <PageAccessGuard featureName="wip-relief" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || loading}
        subName="Planning & Forecasting"
        title="Relief Document Details"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading Details...'}
      >
        {detail && (
          <>
            <DetailsPageHeader
              record={detail}
              can={can}
              api={{
                ...wipApi,
                submit: wipApi.submitRelief,
                reverse: wipApi.reverseRelief,
              }}
              modelName="WIPReliefDocument"
              title={detail ? `Relief Details — ${detail.relief_no}` : 'WIP Relief Details'}
              subTitle={
                <div className="d-flex align-items-center gap-2 mt-1">
                  <StatusBadge value={detail.status} status_display={detail.status_display} />
                  <span className="text-muted font-monospace">{detail.project_code}</span>
                </div>
              }
              fallbackUrl={`/planning-forecasting/construction?tab=wip&sub_tab=relief${detail?.company ? `&company_id=${detail.company}` : ''}`}
              isEditing={false}
              setIsEditing={editModal.show}
              onDelete={() => wipApi.removeRelief(id)}
              onDeleteSuccess={() => router.push(`/planning-forecasting/construction?tab=wip&sub_tab=relief${detail?.company ? `&company_id=${detail.company}` : ''}`)}
              historyFetchData={() => wipApi.getReliefHistory(id)}
              canUpdate={can.update && detail.can_edit}
              canDelete={can.delete && detail.can_delete}
              enableWorkflow={true}
              onWorkflowSuccess={() => {
                loadDetail(false)
                setRefreshKey((k) => k + 1)
              }}
              actions={['submit', 'reverse', 'edit', 'delete', 'history']}
            />

            <Row className="gy-3 gx-3">
              {/* Stacked Layout Column */}
              <Col xs={12}>
                <DetailsCard title="Relief Specifications">
                  <DetailsField label="Relief No" value={detail.relief_no} fontMonospace />
                  <DetailsField label="Project" value={`${detail.project_name} (${detail.project_code})`} />
                  <DetailsField label="Contract" value={detail.contract_no ? `${detail.contract_no} — ${detail.contract_title || ''}` : '—'} />
                  <DetailsField label="Trigger" value={detail.trigger_display || detail.trigger} />
                  <DetailsField label="Relief Date" value={detail.relief_date ? formatDate(detail.relief_date) : '—'} />
                  <DetailsField label="Total Amount" value={formatAmount(detail.total_amount_base || 0)} fontMonospace />
                  {detail.journal_doc_no && (
                    <DetailsField label="Linked Journal Entry" value={detail.journal_doc_no} fontMonospace />
                  )}
                  <DetailsField label="Narration" value={detail.narration || '—'} xl={12} />

                  <Col xs={12}>
                    <hr className="my-2" />
                    <div className="d-flex justify-content-end">
                      <SignatoryApprovalButton
                        signatory_details={detail.signatory_details}
                        signatory_history={detail.signatory_history}
                        objectId={detail.id}
                        modelName="WIPReliefDocument"
                        status={detail.status}
                        uiPermissions={{ canAuditView: true }}
                        onActionSuccess={async () => {
                          await loadDetail(false)
                          setRefreshKey((k) => k + 1)
                        }}
                      />
                    </div>
                  </Col>
                </DetailsCard>
              </Col>

              {/* Relief Lines section using SmartTableSection */}
              <Col xs={12}>
                <SmartTableSection
                  label="Relief Lines"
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
                  searchActions={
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

              {detail.status === 'draft' && (
                <Col xs={12}>
                  <GLPreviewPanel
                    lines={[
                      {
                        account: 'COGS',
                        debit: n(detail.total_amount_base),
                        description: 'Cost of goods sold',
                      },
                      {
                        account: 'WIP (Work in Progress)',
                        credit: n(detail.total_amount_base),
                      },
                    ]}
                    title="GL Preview — on approval"
                    note="Posts Dr COGS / Cr WIP when the signatory approves."
                  />
                </Col>
              )}
            </Row>

            {/* Modals */}
            <ReliefLineModal
              show={lineModal.open}
              onHide={lineModal.hide}
              reliefId={detail.id}
              companyId={detail.company}
              line={activeLine}
              onSaved={async () => {
                await loadDetail(false)
                await loadLines()
              }}
            />

            <RecordHistoryModal
              show={lineHistoryModal.open}
              onHide={lineHistoryModal.hide}
              fetchData={() => wipApi.getReliefLineHistory(activeLine?.id)}
              modelName="Relief Line"
            />

            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() => wipApi.getReliefLineModelHistory({ relief: detail.id })}
            />

            <ActionConfirmModal
              show={deleteConfirmModal.open}
              onHide={() => {
                deleteConfirmModal.hide()
                setLineToDelete(null)
              }}
              onConfirm={handleConfirmDeleteLine}
              actionName="Delete"
              variant="danger"
              message="Are you sure you want to permanently delete this relief line?"
              itemName={lineToDelete ? `${lineToDelete.item_category_name || 'Line Item'} — ${formatAmount(lineToDelete.amount_base)}` : ''}
              submitting={deletingLine}
            />

            <EditReliefModal
              show={editModal.open}
              onHide={editModal.hide}
              relief={detail}
              companyId={detail.company}
              onSaved={async () => {
                await loadDetail(false)
              }}
            />
          </>
        )}
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}
