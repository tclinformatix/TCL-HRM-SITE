import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import StatusBadge from '@/components/planning/StatusBadge'
import { escalationApi } from '../../../utils/stakeholderApi'
import EscalationModal from '../../modals/EscalationModal'

const EscalationsTab = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await escalationApi.list(companyId, projectCode)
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
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={modal.show}>
            New Escalation
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No escalations.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Reason</th>
              <th>Severity</th>
              <th>To</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id}>
                <td>{e.reason}</td>
                <td>
                  <Badge bg={e.severity === 'critical' || e.severity === 'high' ? 'danger' : e.severity === 'medium' ? 'warning' : 'secondary'} className="text-capitalize">
                    {e.severity}
                  </Badge>
                </td>
                <td>{e.escalated_to_name || '—'}</td>
                <td><StatusBadge value={e.status} /></td>
                <td className="text-end text-nowrap">
                  {can.update && e.status !== 'resolved' && (
                    <>
                      <AppButton variant="soft-info" size="sm" icon="solar:check-read-broken" title="Acknowledge" onClick={() => act(() => escalationApi.acknowledge(e.id), 'Acknowledged.')} />
                      <AppButton variant="soft-success" size="sm" icon="solar:check-circle-broken" title="Resolve" className="ms-1" onClick={() => act(() => escalationApi.resolve(e.id, { resolution: 'Resolved' }), 'Resolved.')} />
                    </>
                  )}
                  {can.delete && (
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => act(() => escalationApi.remove(e.id), 'Deleted.')} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <EscalationModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} onSuccess={load} />
    </>
  )
}

export default EscalationsTab
