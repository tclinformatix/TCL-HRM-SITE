import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Col, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import { stakeholderApi } from '../../../utils/stakeholderApi'
import StakeholderModal from '../../modals/StakeholderModal'

const QUAD_LABEL = { manage_closely: 'Manage Closely', keep_satisfied: 'Keep Satisfied', keep_informed: 'Keep Informed', monitor: 'Monitor' }

const RegisterTab = ({ projectCode, companyId, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState(null)
  const modal = useModal()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = await stakeholderApi.list(companyId, projectCode)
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
      await stakeholderApi.remove(r.id)
      showToast('Removed.', 'success')
      load()
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }

  // 3x3 grid: rows = influence high→low, cols = interest low→high
  const grid = useMemo(() => {
    const order = { high: 2, medium: 1, low: 0 }
    const cells = {}
    rows.forEach((s) => {
      const key = `${order[s.influence] ?? 0}-${order[s.interest] ?? 0}`
      ;(cells[key] = cells[key] || []).push(s)
    })
    return cells
  }, [rows])

  return (
    <>
      <div className="d-flex justify-content-end mb-2">
        {can.create && (
          <AppButton variant="primary" size="sm" icon="solar:add-circle-broken" onClick={() => { setSelected(null); modal.show() }}>
            New Stakeholder
          </AppButton>
        )}
      </div>
      <Row className="g-3">
        <Col lg={7}>
          {loading ? (
            <div className="text-center py-4 text-muted"><Spinner animation="border" size="sm" /></div>
          ) : rows.length === 0 ? (
            <InfoAlert variant="info" className="mb-0">No stakeholders.</InfoAlert>
          ) : (
            <Table responsive bordered hover className="align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr className="text-muted" style={{ fontSize: '0.78rem' }}>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Infl/Int</th>
                  <th>Quadrant</th>
                  <th>Sentiment</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-medium">{s.display_name || s.external_name || s.employee_name}</td>
                    <td className="text-capitalize">{(s.role || '').replace(/_/g, ' ')}</td>
                    <td className="text-capitalize">{s.influence}/{s.interest}</td>
                    <td><Badge bg="info">{QUAD_LABEL[s.quadrant] || s.quadrant || '—'}</Badge></td>
                    <td>
                      <Badge bg={s.sentiment === 'positive' ? 'success' : s.sentiment === 'negative' ? 'danger' : 'secondary'} className="text-capitalize">
                        {s.sentiment}
                      </Badge>
                    </td>
                    <td className="text-end text-nowrap">
                      {can.update && (
                        <AppButton variant="soft-secondary" size="sm" icon="solar:pen-2-broken" onClick={() => { setSelected(s); modal.show() }} />
                      )}
                      {can.delete && (
                        <AppButton variant="soft-danger" size="sm" icon="solar:trash-bin-trash-broken" className="ms-1" onClick={() => remove(s)} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Col>
        <Col lg={5}>
          <h6 className="fw-semibold d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:widget-5-broken" className="text-primary" />Power / Interest grid
          </h6>
          <div className="d-flex">
            <div className="d-flex flex-column justify-content-around pe-1 text-muted" style={{ fontSize: 10, writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
              Influence →
            </div>
            <div className="flex-grow-1">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                {[2, 1, 0].map((inf) =>
                  [0, 1, 2].map((intr) => {
                    const items = grid[`${inf}-${intr}`] || []
                    const isManage = inf === 2 && intr === 2
                    const isMonitor = inf === 0 && intr === 0
                    return (
                      <div key={`${inf}-${intr}`} className={`border rounded p-1 ${isManage ? 'bg-danger-subtle' : isMonitor ? 'bg-light' : 'bg-warning-subtle bg-opacity-25'}`} style={{ minHeight: 70 }}>
                        {items.map((s) => (
                          <Badge key={s.id} bg="primary" className="d-block text-truncate mb-1" style={{ fontSize: 9 }}>
                            {s.display_name || s.external_name}
                          </Badge>
                        ))}
                      </div>
                    )
                  })
                )}
              </div>
              <div className="text-center text-muted mt-1" style={{ fontSize: 10 }}>Interest →</div>
            </div>
          </div>
        </Col>
      </Row>
      <StakeholderModal show={modal.open} onHide={modal.hide} projectCode={projectCode} companyId={companyId} record={selected} onSuccess={load} />
    </>
  )
}

export default RegisterTab
