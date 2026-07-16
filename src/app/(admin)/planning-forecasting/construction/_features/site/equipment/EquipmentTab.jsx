'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { equipmentLogApi } from '../utils/siteApi'
import CreateEquipmentModal from './modals/CreateEquipmentModal'

const EquipmentTab = ({ companyId, project, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const createModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await equipmentLogApi.list({ company_id: companyId, project_code: project })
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
      await equipmentLogApi.remove(r.id)
      showToast('Log deleted.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  const avgUtil = rows.length
    ? (rows.reduce((s, r) => s + (Number(r.utilisation_pct) || 0), 0) / rows.length).toFixed(1)
    : null

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <h6 className="mb-0 fw-semibold">
          Equipment Logs{' '}
          {avgUtil != null && (
            <Badge bg="info" className="ms-2">
              Avg util {avgUtil}%
            </Badge>
          )}
        </h6>
        {can.create && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={createModal.show}
          >
            New Log
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">
          No equipment logs yet.
        </InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Date</th>
              <th>Working</th>
              <th>Idle</th>
              <th>Breakdown</th>
              <th>Util %</th>
              <th>Fuel</th>
              <th>Hire</th>
              {can.delete && <th />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{r.log_date ? formatDate(r.log_date) : '—'}</td>
                <td>{r.working_hours ?? 0}h</td>
                <td>{r.idle_hours ?? 0}h</td>
                <td>{r.breakdown_hours ?? 0}h</td>
                <td>
                  <Badge
                    bg={
                      Number(r.utilisation_pct) >= 75
                        ? 'success'
                        : Number(r.utilisation_pct) >= 50
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {r.utilisation_pct ?? '—'}%
                  </Badge>
                </td>
                <td className="small">
                  {r.fuel_cost != null ? formatAmount(r.fuel_cost) : '—'}
                </td>
                <td className="small">
                  {r.hire_cost != null ? formatAmount(r.hire_cost) : '—'}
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
      <CreateEquipmentModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={load}
      />
    </>
  )
}

export default EquipmentTab
