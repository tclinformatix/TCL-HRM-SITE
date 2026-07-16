'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { formatAmount } from '@/utils/numberFormatter'
import { materialReconciliationApi } from '../utils/siteApi'
import CreateReconciliationModal from './modals/CreateReconciliationModal'

const ReconciliationTab = ({ companyId, project, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await materialReconciliationApi.list({ company_id: companyId, project_code: project })
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, project])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (r) => {
    try {
      await materialReconciliationApi.remove(r.id)
      showToast('Record deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">Material Reconciliation</h6>
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={createModal.show}
          >
            New
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No reconciliations yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Item</th>
              <th>Theoretical</th>
              <th>Issued</th>
              <th>Consumed</th>
              <th>Wastage</th>
              <th>Wastage %</th>
              <th>Value</th>
              {can.delete && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.item_ref || r.boq_code || '—'}</td>
                <td>{r.theoretical_qty ?? '—'}</td>
                <td>{r.issued_qty ?? '—'}</td>
                <td>{r.consumed_qty ?? '—'}</td>
                <td>{r.wastage_qty ?? '—'}</td>
                <td>
                  <Badge
                    bg={
                      Number(r.wastage_pct) > 5
                        ? 'danger'
                        : Number(r.wastage_pct) > 2
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {r.wastage_pct ?? '—'}%
                  </Badge>
                </td>
                <td className="small">
                  {r.wastage_value != null ? formatAmount(r.wastage_value) : '—'}
                </td>
                {can.delete && (
                  <td className="text-end">
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      onClick={() => remove(r)}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <CreateReconciliationModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default ReconciliationTab
