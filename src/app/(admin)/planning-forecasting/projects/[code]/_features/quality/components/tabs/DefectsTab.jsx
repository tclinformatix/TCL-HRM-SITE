import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import KanbanBoard from '@/components/planning/KanbanBoard'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { defectApi } from '../../qualityApi'
import DefectModal from '../modals/DefectModal'

const DEFECT_COLUMNS = [
  { key: 'open', label: 'Open', variant: 'secondary' },
  { key: 'in_progress', label: 'In Progress', variant: 'primary' },
  { key: 'fixed', label: 'Fixed', variant: 'info' },
  { key: 'verified', label: 'Verified', variant: 'success' },
  { key: 'closed', label: 'Closed', variant: 'dark' },
]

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
  const [activeDefect, setActiveDefect] = useState(null)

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
    try {
      await defectApi.transition(defect.id, toStatus)
      showToast(`Moved to ${toStatus.replace(/_/g, ' ')}.`, 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Transition not allowed.', 'danger')
    }
  }

  const remove = async (d) => {
    try {
      await defectApi.remove(d.id)
      showToast('Defect deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.auditViewModel && (
          <ModelHistoryButton
            onClick={modelHistoryModal.show}
            title="View Defect Model Audit History"
          />
        )}
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>
            New Defect
          </AppButton>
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
            <>
              <div className="d-flex justify-content-between align-items-start gap-1">
                <span className="fw-semibold fs-13">{d.title}</span>
                <Badge bg={sevColor(d.severity)} className="text-capitalize" style={{ fontSize: 9 }}>{d.severity}</Badge>
              </div>
              <div className="text-muted font-monospace" style={{ fontSize: 10 }}>{d.defect_ref}</div>
              {d.due_date && <div className="text-muted" style={{ fontSize: 10 }}>Due {formatDate(d.due_date)}</div>}
            </>
          )}
          renderActions={(d) => (
            <>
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
      <DefectModal show={modal.open} onHide={modal.hide} companyId={companyId} projectCode={projectCode} onSuccess={load} />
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
    </>
  )
}

export default DefectsTab
