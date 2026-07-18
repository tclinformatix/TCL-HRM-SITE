'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Col, Row, Spinner, Table } from 'react-bootstrap'
import InfoAlert from '@/components/ui/InfoAlert'
import KpiStat from '@/components/planning/KpiStat'
import StatusBadge from '@/components/planning/StatusBadge'
import { showToast } from '@/utils/toast'
import formatDate from '@/utils/formatDate'
import { formatAmount } from '@/utils/numberFormatter'
import { wipApi } from '../../../utils/wipApi'

const LedgerTab = ({ project }) => {
  const [balances, setBalances] = useState([])
  const [ledger, setLedger] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [b, l, a] = await Promise.all([
        wipApi.balances(project).catch(() => null),
        wipApi.ledger({ project_code: project }).catch(() => null),
        wipApi.analytics(project).catch(() => null),
      ])
      setBalances(b?.results || b || [])
      setLedger(l?.results || l || [])
      setAnalytics((a?.data || a)?.summary ? (a?.data || a) : a)
    } catch (err) {
      showToast(err.message, 'danger')
    } finally {
      setLoading(false)
    }
  }, [project])

  useEffect(() => {
    load()
  }, [load])

  const summary = analytics?.summary || {}

  if (loading) {
    return (
      <div className="text-center py-4 text-muted">
        <Spinner animation="border" size="sm" />
      </div>
    )
  }

  return (
    <>
      <Row className="g-2 mb-3">
        <Col xs={6} md={3}>
          <KpiStat
            label="Capitalised"
            value={formatAmount(summary.total_capitalized_base || 0)}
            icon="solar:import-broken"
            variant="primary"
          />
        </Col>
        <Col xs={6} md={3}>
          <KpiStat
            label="Relieved"
            value={formatAmount(summary.total_relieved_base || 0)}
            icon="solar:export-broken"
            variant="success"
          />
        </Col>
        <Col xs={6} md={3}>
          <KpiStat
            label="Outstanding"
            value={formatAmount(summary.total_outstanding_base || 0)}
            icon="solar:wallet-money-broken"
            variant="warning"
          />
        </Col>
        <Col xs={6} md={3}>
          <KpiStat
            label="Relief %"
            value={summary.relief_pct != null ? `${summary.relief_pct}%` : '—'}
            icon="solar:pie-chart-2-broken"
            variant="info"
          />
        </Col>
      </Row>

      <h6 className="fw-semibold mb-2">Balances</h6>
      {balances.length === 0 ? (
        <InfoAlert variant="info">No WIP balances yet.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-3">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Project</th>
              <th>Cost Center</th>
              <th>Category</th>
              <th>Capitalised</th>
              <th>Relieved</th>
              <th>Outstanding</th>
            </tr>
          </thead>
          <tbody>
            {balances.map((b) => (
              <tr key={b.id}>
                <td className="small">{b.project_code || b.project_name || '—'}</td>
                <td className="small">{b.cost_center_name || '—'}</td>
                <td className="small">{b.item_category_name || '—'}</td>
                <td>{formatAmount(b.capitalized_base || 0)}</td>
                <td>{formatAmount(b.relieved_base || 0)}</td>
                <td className="fw-semibold">{formatAmount(b.outstanding_base || 0)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <h6 className="fw-semibold mb-2">Ledger</h6>
      {ledger.length === 0 ? (
        <InfoAlert variant="info" className="mb-0">No WIP entries yet.</InfoAlert>
      ) : (
        <Table responsive bordered hover className="align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr className="text-muted" style={{ fontSize: '0.76rem' }}>
              <th>Date</th>
              <th>Source</th>
              <th>Direction</th>
              <th>Amount</th>
              <th>Journal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {ledger.map((e) => (
              <tr key={e.id}>
                <td className="small">{e.entry_date ? formatDate(e.entry_date) : '—'}</td>
                <td className="small text-capitalize">{e.source_model || '—'}</td>
                <td>
                  <Badge
                    bg={e.direction === 'capitalize' || e.direction === 'debit' ? 'primary' : 'success'}
                    className="text-capitalize"
                  >
                    {e.direction_display || e.direction}
                  </Badge>
                </td>
                <td>{formatAmount(e.amount_base || 0)}</td>
                <td className="small">{e.journal_doc_no || '—'}</td>
                <td>
                  <StatusBadge value={e.status} status_display={e.status_display} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default LedgerTab
