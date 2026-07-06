'use client'

import { useCallback, useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useModal } from '@/hooks/useModalView'
import { assumptionApi, constraintApi } from '../../utils/riskApi'
import ScopedLogModal from '../modals/ScopedLogModal'

export default function LogsTab({ projectCode, companyId, can }) {
  const [assumptions, setAssumptions] = useState([])
  const [constraints, setConstraints] = useState([])
  const aModal = useModal()
  const cModal = useModal()

  const loadA = useCallback(async () => {
    try {
      const d = await assumptionApi.list(companyId, projectCode)
      setAssumptions(d?.results || d || [])
    } catch {
      /* ignore */
    }
  }, [companyId, projectCode])

  const loadC = useCallback(async () => {
    try {
      const d = await constraintApi.list(companyId, projectCode)
      setConstraints(d?.results || d || [])
    } catch {
      /* ignore */
    }
  }, [companyId, projectCode])

  useEffect(() => {
    loadA()
    loadC()
  }, [loadA, loadC])

  return (
    <Row className="g-3">
      <Col lg={6}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h6 className="mb-0 fw-semibold">Assumptions</h6>
          {can.create && (
            <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={aModal.show}>
              Add
            </AppButton>
          )}
        </div>
        {assumptions.length === 0 ? (
          <span className="text-muted small">None.</span>
        ) : (
          assumptions.map((a) => (
            <div key={a.id} className="border rounded px-2 py-1 mb-1">
              <div className="fs-13">{a.statement}</div>
              <div className="text-muted small">
                Validity: {a.validity} · {a.status}
              </div>
            </div>
          ))
        )}
      </Col>
      <Col lg={6}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h6 className="mb-0 fw-semibold">Constraints</h6>
          {can.create && (
            <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={cModal.show}>
              Add
            </AppButton>
          )}
        </div>
        {constraints.length === 0 ? (
          <span className="text-muted small">None.</span>
        ) : (
          constraints.map((c) => (
            <div key={c.id} className="border rounded px-2 py-1 mb-1">
              <div className="fs-13">{c.description}</div>
              <div className="text-muted small text-capitalize">
                {c.constraint_type} · {c.severity} · {c.status}
              </div>
            </div>
          ))
        )}
      </Col>
      <ScopedLogModal
        show={aModal.open}
        onHide={aModal.hide}
        kind="assumption"
        projectCode={projectCode}
        companyId={companyId}
        onSuccess={loadA}
      />
      <ScopedLogModal
        show={cModal.open}
        onHide={cModal.hide}
        kind="constraint"
        projectCode={projectCode}
        companyId={companyId}
        onSuccess={loadC}
      />
    </Row>
  )
}
