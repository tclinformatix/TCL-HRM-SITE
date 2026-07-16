'use client'

import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { workOrderApi } from '../../../utils/constructionApi'
import CreateWorkOrderModal from './modals/CreateWorkOrderModal'

const WorkOrdersTab = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const createModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await workOrderApi.list({ company_id: companyId })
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
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      load()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">Work Orders</h6>
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
            New WO
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No work orders yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>WO No</th>
              <th>Issued To</th>
              <th>Value</th>
              <th>Start</th>
              <th>Due</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.id}>
                <td className="font-monospace small">{w.wo_no}</td>
                <td className="small text-capitalize">{(w.issued_to_type || '').replace(/_/g, ' ')}</td>
                <td>{formatAmount(w.value || 0)}</td>
                <td className="small">{w.start_date ? formatDate(w.start_date) : '—'}</td>
                <td className="small">{w.due_date ? formatDate(w.due_date) : '—'}</td>
                <td>
                  <StatusBadge value={w.status} status_display={w.status_display} />
                </td>
                <td className="text-end">
                  <div className="d-flex gap-1 justify-content-end">
                    {w.status === 'draft' && can.update && (
                      <AppButton
                        variant="soft-success"
                        size="sm"
                        icon="solar:plain-broken"
                        loading={acting}
                        onClick={() => act(() => workOrderApi.issue(w.id), 'Work order issued.')}
                        title="Issue"
                      />
                    )}
                    {w.status === 'draft' && can.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        loading={acting}
                        onClick={() => act(() => workOrderApi.remove(w.id), 'Work order deleted.')}
                        title="Delete"
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <CreateWorkOrderModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default WorkOrdersTab
