import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import StatusBadge from '@/components/planning/StatusBadge'
import { meetingApi } from '../../../utils/stakeholderApi'
import MeetingModal from '../../modals/MeetingModal'
import ActionItemsModal from '../../modals/ActionItemsModal'

const MeetingsTab = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()
  const aiModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await meetingApi.list(companyId, projectCode)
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

  const remove = async (r) => {
    try {
      await meetingApi.remove(r.id)
      showToast('Meeting removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>
            New Meeting
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No meetings.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Title</th>
              <th>Type</th>
              <th>When</th>
              <th>Status</th>
              <th>Actions</th>
              <th className="text-end"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td className="fw-medium">{m.title}</td>
                <td className="text-capitalize">{m.meeting_type}</td>
                <td className="small">{m.scheduled_at ? formatDate(m.scheduled_at) : '—'}</td>
                <td><StatusBadge value={m.status} /></td>
                <td>
                  <Badge bg="light" className="text-dark border">{m.action_item_count ?? 0} items</Badge>
                </td>
                <td className="text-end text-nowrap">
                  <AppButton variant="soft-primary" size="sm" icon="solar:checklist-broken" title="Action items" onClick={() => { setSelected(m); aiModal.show() }} />
                  {can.update && (
                    <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" className="ms-1" onClick={() => { setSelected(m); modal.show() }} />
                  )}
                  {can.delete && (
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => remove(m)} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <MeetingModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
      <ActionItemsModal show={aiModal.open} onHide={aiModal.hide} meeting={selected} can={can} />
    </>
  )
}

export default MeetingsTab
