import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KanbanBoard from '@/components/planning/KanbanBoard'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { defectApi } from '../../qualityApi'
import DefectModal from '../modals/DefectModal'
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

const DefectsTab = ({ companyId, projectCode, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()
  const historyModal = useModal()
  const modelHistoryModal = useModal()
  const deleteModal = useModal()
  const [activeDefect, setActiveDefect] = useState(null)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [selectedDefect, setSelectedDefect] = useState(null)

  const fetchActiveHistory = useCallback(() => {
    if (!activeDefect?.id) return Promise.resolve([])
    return defectApi.history(activeDefect.id)
  }, [activeDefect])

  const fetchModelHistory = useCallback(() => {
    return defectApi.modelHistory(projectCode)
  }, [projectCode])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await defectApi.list(projectCode)
      setRows(Array.isArray(d) ? d : d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => {
    load()
  }, [load])

  const move = async (defect, toStatus) => {
    const originalRows = [...rows]
    setRows((prev) =>
      prev.map((item) => (item.id === defect.id ? { ...item, status: toStatus } : item))
    )

    try {
      await defectApi.transition(defect.id, toStatus)
      showToast(`Moved to ${toStatus.replace(/_/g, ' ')}.`, 'success')
    } catch (err) {
      showToast(err.message || 'Transition not allowed.', 'danger')
      setRows(originalRows)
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
          renderCard={(d) => <DefectCard defect={d} sevColor={sevColor} />}
          allowedTransitions={ALLOWED_TRANSITIONS}
          renderActions={(d) => (
            <>
              {can.update && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:pen-broken"
                  onClick={() => {
                    setSelectedDefect(d)
                    modal.show()
                  }}
                  title="Edit Defect"
                />
              )}
              {can.delete && (
                <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(d)} />
              )}
              {can.auditView && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  icon="solar:history-bold"
                  onClick={() => {
                    setActiveDefect(d)
                    historyModal.show()
                  }}
                  title="View History"
                />
              )}
            </>
          )}
        />
      )}
      <DefectModal
        show={modal.open}
        onHide={() => {
          modal.hide()
          setSelectedDefect(null)
        }}
        companyId={companyId}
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
      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={deleteModal.hide}
        onConfirm={handleConfirmDelete}
        title="Delete Defect"
        message="Are you sure you want to delete this defect?"
        itemName={selected?.title}
        submitting={deleting}
      />
    </>
  )
}

export default DefectsTab
