'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import InfoAlert from '@/components/ui/InfoAlert'
import StatusBadge from '@/components/planning/StatusBadge'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { subcontractPackageApi } from '../../../utils/constructionApi'
import CreatePackageModal from './modals/CreatePackageModal'
import PackageLineModal from './modals/PackageLineModal'

const PackagesTab = ({ companyId, projectOptions, can }) => {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [acting, setActing] = useState(false)
  const createModal = useModal()
  const lineModal = useModal()

  const load = useCallback(
    async (keepId) => {
      setLoading(true)
      try {
        const d = await subcontractPackageApi.list({ company_id: companyId })
        const list = d?.results || []
        setRows(list)
        setSelectedId(keepId || (list[0]?.id ?? null))
      } catch (err) {
        showToast(err.message, 'danger')
      } finally {
        setLoading(false)
      }
    },
    [companyId]
  )

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null)
      return
    }
    try {
      const d = await subcontractPackageApi.get(id)
      setDetail(d?.data || d)
    } catch (err) {
      showToast(err.message, 'danger')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadDetail(selectedId)
  }, [selectedId, loadDetail])

  const act = async (fn, msg) => {
    setActing(true)
    try {
      await fn()
      showToast(msg, 'success')
      await load(selectedId)
      await loadDetail(selectedId)
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setActing(false)
    }
  }

  return (
    <Row>
      <Col lg={4}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h6 className="mb-0 fw-semibold">Packages</h6>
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
            No packages yet.
          </InfoAlert>
        ) : (
          <div className="d-flex flex-column gap-1" style={{
 maxHeight: 520,
overflow: 'auto' 
}}>
            {rows.map((p) => (
              <Card
                key={p.id}
                className={`border ${selectedId === p.id ? 'border-primary' : ''}`}
                role="button"
                onClick={() => setSelectedId(p.id)}
              >
                <CardBody className="p-2 px-3">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold fs-13">{p.package_no}</span>
                    <StatusBadge value={p.status} status_display={p.status_display} />
                  </div>
                  <div className="small text-truncate">
                    {p.title} · {formatAmount(p.package_value || 0)}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Col>
      <Col lg={8}>
        {!detail ? (
          <InfoAlert variant="info" className="mb-0">
            Select a package.
          </InfoAlert>
        ) : (
          <>
            <Card className="border mb-3">
              <CardBody>
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-semibold">
                        {detail.package_no} · {detail.title}
                      </h6>
                      <StatusBadge value={detail.status} status_display={detail.status_display} />
                    </div>
                    <div className="text-muted small">
                      {detail.execution_mode_display || detail.execution_mode} · {formatAmount(detail.package_value || 0)}{' '}
                      {detail.is_back_to_back && (
                        <Badge bg="info" className="ms-1">
                          Back-to-back
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="d-flex gap-1">
                    {detail.status === 'draft' && can.update && (
                      <AppButton
                        variant="soft-success"
                        size="sm"
                        icon="solar:medal-star-broken"
                        loading={acting}
                        onClick={() =>
                          act(
                            () => subcontractPackageApi.award(detail.id),
                            'Package awarded — committed cost recorded.'
                          )
                        }
                      >
                        Award
                      </AppButton>
                    )}
                    {detail.status === 'draft' && can.delete && (
                      <AppButton
                        variant="soft-danger"
                        size="sm"
                        icon="solar:trash-bin-trash-broken"
                        loading={acting}
                        onClick={() =>
                          act(async () => {
                            await subcontractPackageApi.remove(detail.id)
                            setSelectedId(null)
                          }, 'Package deleted.')
                        }
                      >
                        Delete
                      </AppButton>
                    )}
                  </div>
                </div>
                <Row>
                  <Col md={3} xs={6}>
                    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                      Retention %
                    </div>
                    <div>{detail.retention_pct ?? '—'}</div>
                  </Col>
                  <Col md={3} xs={6}>
                    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                      Advance %
                    </div>
                    <div>{detail.advance_pct ?? '—'}</div>
                  </Col>
                  <Col md={3} xs={6}>
                    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                      Adv. Recovery %
                    </div>
                    <div>{detail.advance_recovery_pct ?? '—'}</div>
                  </Col>
                  <Col md={3} xs={6}>
                    <div className="text-muted text-uppercase fw-semibold" style={{ fontSize: '0.6rem' }}>
                      Awarded
                    </div>
                    <div>{detail.awarded_at ? formatDate(detail.awarded_at) : '—'}</div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
            <Card className="border">
              <CardBody>
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="mb-0 fw-semibold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:list-broken" className="text-primary" />
                    BOQ Lines <span className="text-muted small">(sub vs client rate margin)</span>
                  </h6>
                  {detail.status === 'draft' && can.update && (
                    <AppButton variant="soft-primary" size="sm" icon="solar:add-circle-broken" onClick={lineModal.show}>
                      Add Line
                    </AppButton>
                  )}
                </div>
                {(detail.boq_lines || []).length === 0 ? (
                  <span className="text-muted small">No lines.</span>
                ) : (
                  <Table responsive bordered hover className="align-middle mb-0">
                    <thead className="bg-light-subtle">
                      <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
                        <th>Description</th>
                        <th>Qty</th>
                        <th>Sub Rate</th>
                        <th>Client Rate</th>
                        <th>Margin</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.boq_lines.map((l) => (
                        <tr key={l.id}>
                          <td className="small">{l.description || l.boq_line || '—'}</td>
                          <td>{l.quantity ?? '—'}</td>
                          <td className="small">{l.sub_rate != null ? formatAmount(l.sub_rate) : '—'}</td>
                          <td className="small">{l.client_rate != null ? formatAmount(l.client_rate) : '—'}</td>
                          <td className={`small ${Number(l.margin) < 0 ? 'text-danger' : 'text-success'}`}>
                            {l.margin != null ? formatAmount(l.margin) : '—'}
                          </td>
                          <td>{l.amount != null ? formatAmount(l.amount) : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </>
        )}
      </Col>
      <CreatePackageModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        projectOptions={projectOptions}
        onSaved={(id) => load(id)}
      />
      <PackageLineModal
        show={lineModal.open}
        onHide={lineModal.hide}
        packageId={detail?.id}
        project={detail?.project_code}
        onSaved={() => loadDetail(selectedId)}
      />
    </Row>
  )
}

export default PackagesTab
