'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Spinner, Table } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { riskApi } from '../../utils/riskApi'
import RiskModal from '../modals/RiskModal'
import AssessModal from '../modals/AssessModal'
import ResponsesModal from '../modals/ResponsesModal'

const scoreVariant = (s) => (s >= 15 ? 'danger' : s >= 8 ? 'warning' : s > 0 ? 'success' : 'secondary')

export default function RegisterTab({
  projectCode,
  companyId,
  can,
  threatTypeOptions,
  responseStrategyOptions,
  riskStatusOptions,
  probabilityLevelOptions,
  impactLevelOptions,
  riskCategoryOptions,
  employeeOptions,
  projectScheduleOptions,
  scheduleTaskOptions,
  setScheduleId,
}) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const editModal = useModal()
  const assessModal = useModal()
  const respModal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await riskApi.list(companyId, projectCode)
      setRows(d?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load risks.', 'danger')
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
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={() => {
              setSelected(null)
              editModal.show()
            }}
          >
            New Risk
          </AppButton>
        )}
      </div>
      {loading ? (
        <div className="text-center py-4 text-muted">
          <Spinner animation="border" size="sm" />
        </div>
      ) : rows.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No risks logged.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
              <th>Ref</th>
              <th>Title</th>
              <th>Type</th>
              <th>P×I</th>
              <th>Score</th>
              <th>Strategy</th>
              <th>Status</th>
              <th className="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-monospace small">{r.risk_ref}</td>
                <td className="fw-medium">{r.title}</td>
                <td>
                  <Badge bg={r.risk_type === 'opportunity' ? 'success' : 'danger'} className="text-capitalize">
                    {r.risk_type}
                  </Badge>
                </td>
                <td>{r.probability_level}×{r.impact_level}</td>
                <td>
                  <Badge bg={scoreVariant(Number(r.inherent_score) || (r.probability_level * r.impact_level))}>
                    {r.inherent_score ?? r.probability_level * r.impact_level}
                  </Badge>
                </td>
                <td className="text-capitalize">{r.response_strategy || '—'}</td>
                <td><StatusBadge value={r.status} /></td>
                <td className="text-end text-nowrap">
                  {can.update && (
                    <AppButton
                      variant="soft-info"
                      size="sm"
                      icon="solar:scale-broken"
                      title="Assess"
                      onClick={() => {
                        setSelected(r)
                        assessModal.show()
                      }}
                    />
                  )}
                  {can.update && (
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:shield-check-broken"
                      title="Responses"
                      className="ms-1"
                      onClick={() => {
                        setSelected(r)
                        respModal.show()
                      }}
                    />
                  )}
                  {can.update && (
                    <AppButton
                      variant="soft-secondary"
                      size="sm"
                      icon="solar:pen-2-broken"
                      title="Edit"
                      className="ms-1"
                      onClick={() => {
                        setSelected(r)
                        editModal.show()
                      }}
                    />
                  )}
                  {can.update && r.status !== 'closed' && (
                    <AppButton
                      variant="soft-success"
                      size="sm"
                      icon="solar:check-circle-broken"
                      title="Close"
                      className="ms-1"
                      onClick={() =>
                        act(
                          () => riskApi.close(r.id, { closure_reason: 'Closed from register' }),
                          'Risk closed.'
                        )
                      }
                    />
                  )}
                  {can.delete && (
                    <AppButton
                      variant="soft-danger"
                      size="sm"
                      icon="solar:trash-bin-trash-broken"
                      title="Delete"
                      className="ms-1"
                      onClick={() => act(() => riskApi.remove(r.id), 'Risk deleted.')}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <RiskModal
        show={editModal.open}
        onHide={editModal.hide}
        projectCode={projectCode}
        companyId={companyId}
        record={selected}
        onSuccess={load}
        threatTypeOptions={threatTypeOptions}
        responseStrategyOptions={responseStrategyOptions}
        riskStatusOptions={riskStatusOptions}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
        riskCategoryOptions={riskCategoryOptions}
        employeeOptions={employeeOptions}
        projectScheduleOptions={projectScheduleOptions}
        scheduleTaskOptions={scheduleTaskOptions}
        setScheduleId={setScheduleId}
      />
      <AssessModal
        show={assessModal.open}
        onHide={assessModal.hide}
        risk={selected}
        onSuccess={load}
        probabilityLevelOptions={probabilityLevelOptions}
        impactLevelOptions={impactLevelOptions}
      />
      <ResponsesModal
        show={respModal.open}
        onHide={respModal.hide}
        risk={selected}
        can={can}
        responseStrategyOptions={responseStrategyOptions}
      />
    </>
  )
}
