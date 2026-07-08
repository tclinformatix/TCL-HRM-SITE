import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { ncrApi } from '../../qualityApi'
import NcrModal from '../modals/NcrModal'
import DispositionModal from '../modals/DispositionModal'

const sevColor = (s) => (['critical', 'blocker', 'high'].includes(s) ? 'danger' : ['major', 'medium'].includes(s) ? 'warning' : 'secondary')

const NcrsTab = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const createModal = useModal()
  const dispoModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await ncrApi.list(companyId)
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId])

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
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
            New NCR
          </AppButton>
        )}
      </div>
      {loading ? (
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
              <th>CoNC</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <tr key={n.id}>
                <td className="font-monospace small">{n.ncr_ref}</td>
                <td>
                  <Badge bg={sevColor(n.severity)} className="text-capitalize">
                    {n.severity}
                  </Badge>
                </td>
                <td className="text-capitalize">{(n.disposition || '').replace(/_/g, ' ') || '—'}</td>
                <td>
                  <StatusBadge value={n.status} />
                </td>
                <td>{n.cost_of_nonconformance != null ? formatAmount(n.cost_of_nonconformance) : '—'}</td>
                <td className="text-end text-nowrap">
                  {can.update && n.status !== 'closed' && (
                    <AppButton
                      variant="soft-info"
                      size="sm"
                      icon="solar:clipboard-check-broken"
                      title="Disposition"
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
                      onClick={() => act(() => ncrApi.close(n.id), 'NCR closed.')}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <NcrModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSuccess={load} />
      <DispositionModal show={dispoModal.open} onHide={dispoModal.hide} ncr={selected} onSuccess={load} />
    </>
  )
}

export default NcrsTab
