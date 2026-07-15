'use client'

import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/planning/StatusBadge'
import { contractApi, revenueRecognitionApi } from '../../../utils/constructionApi'
import RevRecModal from './modals/RevRecModal'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const RevRecTab = ({ companyId }) => {
  const { loading: permissionsLoading, can } = useModulePermissions('billing-revrec')
  const [contracts, setContracts] = useState([])
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [acting, setActing] = useState(false)
  const runModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, r] = await Promise.all([
        contractApi.list({
 company_id: companyId,
status: 'active' 
}),
        revenueRecognitionApi.list({ company_id: companyId }),
      ])
      setContracts(c?.results || [])
      setRows(r?.results || [])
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

  if (permissionsLoading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">Checking permissions...</p>
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="POC Revenue" />
  }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">POC Revenue Recognition Runs</h6>
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={runModal.show}>
            New Run
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No recognition runs yet.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.74rem' }}>
              <th>Run</th>
              <th>Contract</th>
              <th>Method</th>
              <th>As Of</th>
              <th>% Complete</th>
              <th>Period Rev</th>
              <th>Unbilled</th>
              <th>Deferred</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-monospace small">{r.run_no}</td>
                <td className="small">{r.contract_no}</td>
                <td className="small text-capitalize">{r.method_display || r.method}</td>
                <td className="small">{r.as_of_date ? formatDate(r.as_of_date) : '—'}</td>
                <td>{r.percent_complete != null ? `${Number(r.percent_complete).toFixed(1)}%` : '—'}</td>
                <td className="small">{formatAmount(r.period_revenue || 0)}</td>
                <td className="small text-success">{formatAmount(r.unbilled_amount || 0)}</td>
                <td className="small text-danger">{formatAmount(r.deferred_amount || 0)}</td>
                <td>
                  <StatusBadge value={r.status} status_display={r.status_display} />
                </td>
                <td className="text-end">
                  <div className="d-flex gap-1 justify-content-end">
                    {r.status === 'draft' && can.post && (
                      <AppButton variant="soft-success" size="sm" icon="solar:upload-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.post(r.id), 'Run posted to GL.')} title="Post" />
                    )}
                    {r.status === 'posted' && can.post && (
                      <AppButton variant="soft-warning" size="sm" icon="solar:undo-left-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.reverse(r.id), 'Run reversed.')} title="Reverse" />
                    )}
                    {r.status === 'draft' && can.delete && (
                      <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" loading={acting} onClick={() => act(() => revenueRecognitionApi.remove(r.id), 'Run deleted.')} title="Delete" />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <RevRecModal show={runModal.open} onHide={runModal.hide} contracts={contracts} onSaved={load} can={can} />
    </>
  )
}

export default RevRecTab
