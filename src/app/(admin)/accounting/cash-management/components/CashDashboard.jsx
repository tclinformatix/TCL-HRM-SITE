'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Row, Col, Form, Card, Table, Spinner, Badge } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import LoadingComponent from '@/components/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import { formatAmount } from '@/utils/numberFormatter'
import { toArray } from '../../accounting-configuration/shared/normalize'
import RestrictCashModal from '../modals/RestrictCashModal'
import { cashApi } from '../utils/cashApi'

const StatCard = ({ icon, label, value, variant = 'primary' }) => (
  <Col md={3} sm={6}>
    <Card className="mb-3">
      <Card.Body className="d-flex align-items-center gap-3">
        <div className={`avatar-md bg-${variant}-subtle text-${variant} d-flex align-items-center justify-content-center rounded`} style={{ width: 48, height: 48 }}>
          <IconifyIcon icon={icon} className="fs-3" />
        </div>
        <div>
          <div className="text-muted small">{label}</div>
          <h4 className="mb-0">{formatAmount(value)}</h4>
        </div>
      </Card.Body>
    </Card>
  </Col>
)

/** Cash position dashboard: totals, per-account breakdown, restricted-cash control. */
const CashDashboard = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const companyId = searchParams.get('company') || ''

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)
  const [asOf, setAsOf] = useState('')
  const [position, setPosition] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showRestrict, setShowRestrict] = useState(false)
  const [bankAccounts, setBankAccounts] = useState([])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await cashApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (e) { showAlert(e.message, 'danger') } finally { setInitLoading(false) }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    if (!companyId) return
    try {
      setLoading(true)
      const [pos, ba] = await Promise.all([
        cashApi.companyPosition(companyId, asOf || undefined),
        cashApi.lookups.bankAccounts(companyId).catch(() => ({ results: [] })),
      ])
      setPosition(pos)
      setBankAccounts(toArray(ba?.results ?? ba?.data ?? ba))
    } catch (e) { showAlert(`Failed to load cash position: ${e.message}`, 'danger') } finally { setLoading(false) }
  }, [companyId, asOf]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (uiPermissions.canView) load() }, [load, uiPermissions.canView])

  const companyOptions = useMemo(() => companies.map((c) => ({ value: String(c.id), label: c.company_name })), [companies])
  const totals = position?.totals || {}
  const accounts = toArray(position?.accounts)

  if (initLoading) return <LoadingComponent subName="Accounting" title="Cash Management" message="Loading companies…" />

  return (
    <div className="p-3">
      <Row className="g-2 align-items-end mb-3">
        <Col md={4}>
          <Form.Label className="small text-muted mb-1">Company</Form.Label>
          <Form.Select value={companyId} onChange={(e) => patchUrl({ company: e.target.value })}>
            {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Form.Select>
        </Col>
        <Col md={3}>
          <Form.Label className="small text-muted mb-1">As of</Form.Label>
          <Form.Control type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
        </Col>
        <Col md={5} className="d-flex justify-content-end gap-2">
          <AppButton variant="soft-secondary" onClick={load}><IconifyIcon icon="solar:refresh-broken" className="me-1" />Refresh</AppButton>
          {uiPermissions.canCreate && (
            <AppButton variant="primary" onClick={() => setShowRestrict(true)}>
              <IconifyIcon icon="solar:lock-keyhole-broken" className="me-1" />Restrict Cash
            </AppButton>
          )}
        </Col>
      </Row>

      {loading ? (
        <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
      ) : (
        <>
          <Row>
            <StatCard icon="solar:wallet-money-broken" label="GL Balance" value={totals.gl_balance} variant="primary" />
            <StatCard icon="solar:lock-keyhole-broken" label="Restricted" value={totals.restricted} variant="warning" />
            <StatCard icon="solar:bill-list-broken" label="Outstanding Cheques" value={totals.outstanding_cheques} variant="info" />
            <StatCard icon="solar:hand-money-broken" label="Available" value={totals.available} variant="success" />
          </Row>

          <Card>
            <Card.Header className="d-flex align-items-center justify-content-between">
              <h5 className="mb-0">Per-account position</h5>
              <Badge bg="light" text="dark">{accounts.length} account(s)</Badge>
            </Card.Header>
            <div className="table-responsive">
              <Table className="align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr><th>Account</th><th className="text-end">GL Balance</th><th className="text-end">Restricted</th><th className="text-end">Outstanding</th><th className="text-end">Available</th></tr>
                </thead>
                <tbody>
                  {accounts.length === 0 ? (
                    <tr><td colSpan={5} className="text-center text-muted py-4">No active bank accounts.</td></tr>
                  ) : accounts.map((a) => (
                    <tr key={a.bank_account}>
                      <td>{a.bank_name}-{a.account_number}</td>
                      <td className="text-end">{formatAmount(a.gl_balance)}</td>
                      <td className="text-end">{formatAmount(a.restricted)}</td>
                      <td className="text-end">{formatAmount(a.outstanding_cheques)}</td>
                      <td className="text-end fw-semibold">{formatAmount(a.available)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card>
        </>
      )}

      <RestrictCashModal
        show={showRestrict}
        bankAccounts={bankAccounts}
        onHide={() => setShowRestrict(false)}
        onSaved={() => { setShowRestrict(false); load() }}
        showAlert={showAlert}
      />
    </div>
  )
}

export default CashDashboard
