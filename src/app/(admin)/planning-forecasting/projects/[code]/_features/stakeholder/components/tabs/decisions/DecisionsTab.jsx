import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import { decisionApi } from '../../../utils/stakeholderApi'
import DecisionModal from '../../modals/DecisionModal'

const DecisionsTab = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await decisionApi.list(companyId, projectCode)
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, projectCode])

  useEffect(() => {
    load()
  }, [load])

  const act = async (fn, msg) => {
    try {
      await fn()
      showToast(msg, 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>
            New Decision
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No decisions logged.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Ref</th>
              <th>Title</th>
              <th>Type</th>
              <th>Date</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td className="font-monospace small">{d.decision_ref}</td>
                <td className="fw-medium">{d.title}</td>
                <td className="text-capitalize">{d.decision_type}</td>
                <td className="small">{d.decision_date ? formatDate(d.decision_date) : '—'}</td>
                <td><StatusBadge value={d.status} /></td>
                <td className="text-end text-nowrap">
                  {can.update && d.status === 'proposed' && (
                    <AppButton variant="soft-warning" size="sm" icon="solar:plain-broken" title="Submit" onClick={() => act(() => decisionApi.submit(d.id), 'Submitted for approval.')} />
                  )}
                  {can.update && (
                    <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" className="ms-1" onClick={() => { setSelected(d); modal.show() }} />
                  )}
                  {can.delete && (
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => decisionApi.remove(d.id), 'Deleted.')} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <DecisionModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
    </>
  )
}

export default DecisionsTab
