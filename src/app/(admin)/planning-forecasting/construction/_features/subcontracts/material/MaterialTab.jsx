'use client'

import { useCallback, useEffect, useState } from 'react'
import { Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { materialToScApi } from '../../../utils/constructionApi'
import CreateMaterialModal from './modals/CreateMaterialModal'

const MaterialTab = ({ companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await materialToScApi.list({ company_id: companyId })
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

  const remove = async (r) => {
    try {
      await materialToScApi.remove(r.id)
      showToast('Record deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">Material Issued to Subcontractor</h6>
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={createModal.show}>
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
          No material issues yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Item</th>
              <th>Issued Qty</th>
              <th>Issue Value</th>
              <th>Recovered</th>
              <th>Outstanding</th>
              <th>Date</th>
              {can.delete && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.item_ref || r.material_issue_ref || '—'}</td>
                <td>{r.issued_qty ?? '—'}</td>
                <td>{formatAmount(r.issue_value || 0)}</td>
                <td>{formatAmount(r.recovered_value || 0)}</td>
                <td className="text-warning">{formatAmount(r.outstanding_recovery || 0)}</td>
                <td className="small">{r.issue_date ? formatDate(r.issue_date) : '—'}</td>
                {can.delete && (
                  <td className="text-end">
                    <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" onClick={() => remove(r)} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <CreateMaterialModal show={createModal.open} onHide={createModal.hide} companyId={companyId} onSaved={load} />
    </>
  )
}

export default MaterialTab
