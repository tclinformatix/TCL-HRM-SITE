import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { ncrApi } from '../../qualityApi'
import NcrModal from '../modals/NcrModal'
import DispositionModal from '../modals/DispositionModal'

const sevColor = (s) => {
  const low = s?.toLowerCase()
  if (['critical', 'blocker', 'high'].includes(low)) return 'danger'
  if (['major', 'medium'].includes(low)) return 'warning'
  if (['minor', 'cosmetic'].includes(low)) return 'primary'
  return 'secondary'
}

const NcrsTab = ({ companyId, projectCode, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [closing, setClosing] = useState(false)
  const [utilsData, setUtilsData] = useState(null)
  const [utilsLoading, setUtilsLoading] = useState(false)

  const createModal = useModal()
  const dispoModal = useModal()
  const historyModal = useModal()
  const modelHistoryModal = useModal()
  const deleteModal = useModal()
  const closeConfirmModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await ncrApi.list(projectCode)
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (projectCode) {
      setUtilsLoading(true)
      ncrApi.utils(projectCode)
        .then((res) => {
          if (res) {
            setUtilsData(res)
          }
        })
        .catch((err) => {
          showToast(err.message || 'Failed to load NCR options.', 'danger')
        })
        .finally(() => {
          setUtilsLoading(false)
        })
    }
  }, [projectCode])

  const fetchActiveHistory = useCallback(() => {
    if (!selected?.id) return Promise.resolve([])
    return ncrApi.history(selected.id)
  }, [selected])

  const fetchModelHistory = useCallback(() => {
    return ncrApi.modelHistory(projectCode)
  }, [projectCode])

  const remove = (ncr) => {
    setSelected(ncr)
    deleteModal.show()
  }

  const handleConfirmDelete = async () => {
    if (!selected) return
    setDeleting(true)
    try {
      await ncrApi.remove(selected.id)
      showToast('NCR deleted.', 'success')
      deleteModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to delete NCR.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  const promptClose = (ncr) => {
    setSelected(ncr)
    closeConfirmModal.show()
  }

  const handleConfirmClose = async () => {
    if (!selected) return
    setClosing(true)
    try {
      await ncrApi.close(selected.id)
      showToast('NCR closed.', 'success')
      closeConfirmModal.hide()
      setSelected(null)
      load()
    } catch (err) {
      showToast(err.message || 'Failed to close NCR.', 'danger')
    } finally {
      setClosing(false)
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end gap-2 mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
            New NCR
          </AppButton>
        )}
        {can.auditViewModel && (
          <ModelHistoryButton
            onClick={modelHistoryModal.show}
            title="View NCR Model Audit History"
          />
        )}
      </div>
      {loading || utilsLoading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No non-conformance reports.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Ref</th>
              <th>Severity</th>
              <th>Disposition</th>
              <th>Status</th>
              <th className="text-end">CoNC</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <tr key={n.id}>
                <td className="font-monospace small">{n.ncr_ref}</td>
                <td>
                  <Badge bg={sevColor(n.severity)} className="text-capitalize">
                    {utilsData?.severity?.[n.severity] || n.severity}
                  </Badge>
                </td>
                <td className="text-capitalize">
                  {utilsData?.disposition_choice?.[n.disposition] || (n.disposition || '').replace(/_/g, ' ') || '—'}
                </td>
                <td>
                  <StatusBadge value={n.status} />
                </td>
                <td className="text-end">{n.cost_of_nonconformance != null ? formatAmount(n.cost_of_nonconformance) : '—'}</td>
                <td className="text-end text-nowrap">
                  {can.auditView && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:history-broken"
                      title="View History"
                      onClick={() => {
                        setSelected(n)
                        historyModal.show()
                      }}
                    />
                  )}
                  {can.update && n.status !== 'closed' && (
                    <AppButton
                      variant="soft-info"
                      size="sm"
                      icon="solar:clipboard-check-broken"
                      title="Disposition"
                      className="ms-1"
                      onClick={() => {
                        setSelected(n)
                        dispoModal.show()
                      }}
                    />
                  )}
                  {can.update && n.status !== 'closed' && (
                    <AppButton
                      variant="soft-success"
                      size="sm"
                      icon="solar:check-circle-broken"
                      title="Close"
                      className="ms-1"
                      onClick={() => promptClose(n)}
                    />
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      title="Delete"
                      className="ms-1"
                      onClick={() => remove(n)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <NcrModal
        show={createModal.open}
        onHide={createModal.hide}
        projectCode={projectCode}
        utilsData={utilsData}
        utilsLoading={utilsLoading}
        onSuccess={load}
      />
      <DispositionModal
        show={dispoModal.open}
        onHide={dispoModal.hide}
        ncr={selected}
        projectCode={projectCode}
        utilsData={utilsData}
        utilsLoading={utilsLoading}
        onSuccess={load}
      />
      <RecordHistoryModal
        show={historyModal.open}
        onHide={() => {
          historyModal.hide()
          setSelected(null)
        }}
        fetchData={fetchActiveHistory}
        modelName={`NCR: ${selected?.ncr_ref || ''}`}
      />
      <HistoryViewModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={fetchModelHistory}
      />
      <DeleteConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide()
          setSelected(null)
        }}
        onConfirm={handleConfirmDelete}
        title="Delete NCR"
        message="Are you sure you want to delete this non-conformance report?"
        itemName={selected?.ncr_ref}
        submitting={deleting}
      />
      <ActionConfirmModal
        show={closeConfirmModal.open}
        onHide={() => {
          closeConfirmModal.hide()
          setSelected(null)
        }}
        onConfirm={handleConfirmClose}
        actionName="Close"
        variant="danger"
        icon="solar:close-circle-broken"
        message="Are you sure you want to close this non-conformance report? This action cannot be undone."
        submitting={closing}
      />
    </>
  )
}

export default NcrsTab
