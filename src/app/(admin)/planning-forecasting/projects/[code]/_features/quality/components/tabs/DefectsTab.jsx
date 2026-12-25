import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner } from 'react-bootstrap'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import InfoAlert from '@/components/ui/InfoAlert'
import KanbanBoard from '@/components/planning/KanbanBoard'
import {
  ActionConfirmModal,
  AppButton,
  RecordHistoryModal,
  HistoryViewModal,
  showToast,
  formatDate,
  ModelHistoryButton,
  useModal,
} from '@/core'
import { defectApi } from '../../qualityApi'
import DefectModal from '../modals/DefectModal'
import DefectDetailModal from '../modals/DefectDetailModal'
import DefectCard from '../DefectCard'

const DEFECT_COLUMNS = [
  { key: 'open', label: 'Open', variant: 'secondary' },
  { key: 'assigned', label: 'Assigned', variant: 'primary' },
  { key: 'in_progress', label: 'In Progress', variant: 'warning' },
  { key: 'fixed', label: 'Fixed', variant: 'info' },
  { key: 'verified', label: 'Verified', variant: 'success' },
  { key: 'closed', label: 'Closed', variant: 'dark' },
  { key: 'rejected', label: 'Rejected', variant: 'danger' },
  { key: 'reopened', label: 'Reopened', variant: 'secondary' },
]

const ALLOWED_TRANSITIONS = {
  open: ['in_progress', 'assigned', 'rejected'],
  assigned: ['rejected', 'open', 'in_progress', 'fixed'],
  in_progress: ['rejected', 'assigned', 'fixed'],
  fixed: ['verified', 'rejected', 'reopened'],
  verified: ['closed', 'reopened'],
  closed: ['reopened'],
  rejected: ['open', 'reopened'],
  reopened: ['in_progress', 'assigned', 'rejected'],
}

const sevColor = (s) => {
  const low = s?.toLowerCase()
  if (['critical', 'blocker', 'high'].includes(low)) return 'danger'
  if (['major', 'medium'].includes(low)) return 'warning'
  if (['minor', 'cosmetic'].includes(low)) return 'primary'
  return 'secondary'
}

const DefectsTab = ({ projectCode, can }) => {
  const queryClient = useQueryClient()
  const defectsQueryKey = ['pf-quality-defects', projectCode]
  const modal = useModal()
  const historyModal = useModal()
  const modelHistoryModal = useModal()
  const deleteModal = useModal()
  const detailModal = useModal()
  const [activeDefect, setActiveDefect] = useState(null)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedDefect, setSelectedDefect] = useState(null)
  const [viewDefectId, setViewDefectId] = useState(null)

  const fetchActiveHistory = useCallback(() => {
    if (!activeDefect?.id) return Promise.resolve([])
    return defectApi.history(activeDefect.id)
  }, [activeDefect])

  const fetchModelHistory = useCallback(() => {
    return defectApi.modelHistory(projectCode)
  }, [projectCode])

  const { data: rows = [], isFetching: loading, error: loadError, refetch: load } = useQuery({
    queryKey: defectsQueryKey,
    queryFn: async () => {
      const d = await defectApi.list(projectCode)
      return Array.isArray(d) ? d : d?.results || []
    },
    enabled: Boolean(projectCode),
    retry: false,
  })

  useEffect(() => {
    if (loadError) {
      showToast(loadError.message, 'danger')
    }
  }, [loadError])

  const move = async (defect, toStatus) => {
    const originalRows = [...rows]
    queryClient.setQueryData(defectsQueryKey, (prev = []) =>
      prev.map((item) => (item.id === defect.id ? { ...item, status: toStatus } : item))
    )

    try {
      await defectApi.transition(defect.id, toStatus)
      showToast(`Moved to ${toStatus.replace(/_/g, ' ')}.`, 'success')
    } catch (err) {
      showToast(err.message || 'Transition not allowed.', 'danger')
      queryClient.setQueryData(defectsQueryKey, originalRows)
    }
  }

  const remove = (d) => {
    setSelected(d)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!selected) return
    setDeleting(true)
    try {
      await defectApi.remove(selected.id)
      showToast('Defect deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete defect.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() => {
              setSelectedDefect(null)
              modal.show()
            }}
          >
            New Defect
          </AppButton>
        )}
        {can.auditViewModel && (
          <ModelHistoryButton
            onClick={modelHistoryModal.show}
            title="View Defect Model Audit History"
          />
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No defects. Failed inspections also auto-raise defects.
        </InfoAlert>
      ) : (
        <KanbanBoard
          columns={DEFECT_COLUMNS}
          items={rows}
          getColumn={(d) => d.status}
          onMove={can.update ? move : undefined}
          renderCard={(d) => (
            <DefectCard
              defect={d}
              can={can}
              onView={() => {
                setViewDefectId(d.id)
                detailModal.show()
              }}
              onEdit={() => {
                setSelectedDefect(d)
                modal.show()
              }}
              onDelete={() => remove(d)}
              onHistory={() => {
                setActiveDefect(d)
                historyModal.show()
              }}
            />
          )}
          allowedTransitions={ALLOWED_TRANSITIONS}
        />
      )}
      <DefectModal
        show={modal.open}
        onHide={() => {
          modal.hide()
          setSelectedDefect(null)
        }}
        projectCode={projectCode}
        onSuccess={load}
        defect={selectedDefect}
      />
      <RecordHistoryModal
        show={historyModal.open}
        onHide={historyModal.hide}
        fetchData={fetchActiveHistory}
        modelName={`Defect: ${activeDefect?.defect_ref || ''}`}
      />
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={fetchModelHistory}
      />
      <ActionConfirmModal
        actionName="Delete"
        actionTimeName="Deleting..."
        variant="danger"
        icon="solar:trash-bin-minimalistic-broken"
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleConfirmDelete}
        title="Delete Defect"
        message="Are you sure you want to delete this defect?"
        itemName={selected?.title}
        submitting={deleting}
      />
      <DefectDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide()
          setViewDefectId(null)
        }}
        defectId={viewDefectId}
        projectCode={projectCode}
      />
    </>
  )
}

export default DefectsTab
