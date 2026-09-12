'use client'

import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import { amount, compact, money, percent } from './payrollAnalytics'

/**
 * What the next pay period is likely to cost.
 *
 * There is no forecasting model in this codebase and this does not invent one. It
 * states a base — the most recent settled period's actual cost — and three
 * adjustments, each derived from a record that already exists: joiners since,
 * leavers since, and approved salary increments.
 *
 * ## `not_modelled` is shown, not buried
 *
 * A forecast whose omissions are invisible gets read as complete, which is the
 * failure this band guards against. The backend names everything the estimate does
 * not cover on the response itself, and it is rendered in full rather than
 * summarised — an estimate that quietly ignores overtime is worse than no estimate
 * for anybody budgeting from it.
 */
const ForecastBand = ({ forecast }) => {
  const { value: data } = useLastGood(forecast.data)

  const estimate = data?.estimate
  const recovery = data?.committed_recovery || {}
  const change = amount(estimate?.change)

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
          <IconifyIcon icon="solar:graph-new-broken" className="text-primary fs-20" />
          <div className="fw-semibold" style={{ fontSize: '0.9rem' }}>
            {data?.next_period?.name ? `Next: ${data.next_period.name}` : 'Next period'}
          </div>
          <Badge bg="secondary-subtle" text="secondary-emphasis" style={{ fontSize: '0.64rem' }}>
            Estimated
          </Badge>
        </div>

        <WidgetBoundary
          bare
          minHeight={140}
          status={forecast.status === 'loading' && data ? 'ready' : forecast.status}
          error={forecast.error}
          onRetry={forecast.refetch}
          isEmpty={forecast.status === 'ready' && Boolean(data) && !estimate}
          emptyMessage="Nothing settled to forecast from"
          emptyHint={data?.reason}>
          <>
            <Row className="g-2">
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Base period"
                  value={compact(data?.base?.gross)}
                  sub={data?.base_period?.name || ''}
                  icon="solar:history-broken"
                  variant="secondary"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Estimated gross"
                  value={compact(estimate?.gross)}
                  sub={`${change >= 0 ? '+' : '−'}${compact(Math.abs(change))} vs base`}
                  icon="solar:banknote-2-broken"
                  variant={change >= 0 ? 'warning' : 'success'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Change"
                  value={percent(estimate?.change_percent)}
                  sub="On the base period"
                  icon="solar:transfer-horizontal-broken"
                  variant="info"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Committed recovery"
                  value={compact(recovery.total)}
                  sub="Loan and advance installments due"
                  icon="solar:card-recive-broken"
                  variant="primary"
                />
              </Col>
            </Row>

            {(data?.adjustments || []).length > 0 && (
              <div className="table-responsive mt-3">
                <Table size="sm" className="mb-0 align-middle" style={{ fontSize: '0.78rem' }}>
                  <tbody>
                    {data.adjustments.map((row) => (
                      <tr key={row.key}>
                        <td className="fw-semibold">{row.label}</td>
                        <td className="text-muted d-none d-md-table-cell"
                            style={{ fontSize: '0.72rem' }}>
                          {row.basis}
                        </td>
                        <td className="text-end">{fmtInt(row.count)}</td>
                        <td className={`text-end font-monospace text-${row.direction === 'up' ? 'warning' : 'success'}-emphasis`}>
                          {row.direction === 'up' ? '+' : '−'}{money(row.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}

            {data?.not_modelled?.length > 0 && (
              <div
                className="d-flex gap-2 mt-3 p-2 rounded-3 border border-secondary-subtle bg-secondary-subtle"
                style={{ fontSize: '0.72rem', lineHeight: 1.5 }}>
                <IconifyIcon icon="solar:info-circle-broken"
                             className="text-secondary fs-16 flex-shrink-0" />
                <div>
                  <span className="fw-semibold">This estimate does not model: </span>
                  <ul className="mb-0 ps-3">
                    {data.not_modelled.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default ForecastBand
