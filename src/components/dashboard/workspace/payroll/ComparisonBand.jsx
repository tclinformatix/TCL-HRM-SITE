'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import DeltaBadge from '@/components/dashboard/DeltaBadge'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import { fmtInt, useLastGood } from '@/components/dashboard/dashboardHelpers'
import {
  FORMAT_ICON, FORMAT_LABEL, useReportDownload,
} from '../reportDownload'
import WidgetBoundary from '../WidgetBoundary'
import { PERIOD_DROPDOWN, periodOptions } from './payrollFilters'
import { amount, compact, money, moneyDelta, percent } from './payrollAnalytics'

/**
 * Two pay periods, side by side, and the people who account for the difference.
 *
 * ## The reconciliation is the point of this band
 *
 * "June cost 12.4M, July cost 13.1M" is a fact nobody can act on. Every other
 * payroll screen in this system can already produce it. What none of them produce
 * is the decomposition: the movement is exactly the joiners, plus the leavers, plus
 * the people in both periods whose pay changed — three groups that partition
 * everybody paid in either period, so they add up to the whole difference by
 * construction.
 *
 * That construction is why the residual is reported rather than absorbed. There is
 * no arithmetic reason for one; a non-zero residual means a payroll record changed
 * between the two reads, and folding it into the largest group would present a
 * decomposition that quietly does not add up.
 *
 * ## Why periods and not runs
 *
 * `service_payroll/reports/payroll_comparison` compares two payroll RUNS and this
 * band borrows its vocabulary wholesale — Baseline, Comparison, and the three
 * reasons Joined / Left / Pay changed — so a reader who downloads the PDF sees the
 * same decomposition they were just looking at. But a pay period may hold several
 * runs, and comparing one run of June against one run of July silently drops the
 * rest. The question a manager asks is about months, so the band asks it about
 * periods and offers the report only when each side happens to resolve to exactly
 * one run.
 *
 * ## The deduction table is in waterfall order
 *
 * Not sorted by size of movement. The family payroll applies LAST is the one that
 * goes short when a salary cannot cover everything, so the sequence is part of the
 * answer — the same reason `DeductionBand` gives for the same decision. Sorting by
 * magnitude would make a tidier table of a different question.
 */

const REASON_ICON = {
  joined: 'solar:user-plus-broken',
  left: 'solar:user-minus-broken',
  changed: 'solar:transfer-horizontal-broken',
}
const REASON_VARIANT = { joined: 'success', left: 'danger', changed: 'info' }

/** A signed money amount, coloured by direction rather than by sign alone. */
const Movement = ({ value, higherIsBetter = true }) => {
  const number = amount(value)
  if (number === 0) return <span className="text-muted">—</span>
  const good = (number > 0) === higherIsBetter
  return (
    <span className={`fw-semibold text-${good ? 'success' : 'danger'}-emphasis`}>
      {number > 0 ? '+' : '−'}{money(Math.abs(number))}
    </span>
  )
}

const PeopleGroup = ({ group, groupKey }) => {
  const variant = REASON_VARIANT[groupKey]
  if (!group?.count) return null

  return (
    <div className="border rounded-3 h-100 d-flex flex-column">
      <div className={`d-flex align-items-center gap-2 px-2 py-2 border-bottom bg-${variant}-subtle`}>
        <IconifyIcon icon={REASON_ICON[groupKey]} className={`text-${variant} flex-shrink-0`}
                     style={{ width: 16, height: 16 }} />
        <span className={`fw-semibold text-${variant}-emphasis text-truncate`}
              style={{ fontSize: '0.76rem' }}>
          {group.reason}
        </span>
        <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`} className="ms-auto flex-shrink-0"
               style={{ fontSize: '0.62rem' }}>
          {fmtInt(group.count)}
        </Badge>
        <span className="fw-semibold flex-shrink-0" style={{ fontSize: '0.74rem' }}>
          <Movement value={group.total} />
        </span>
      </div>
      <div style={{ maxHeight: 190, overflowY: 'auto' }}>
        {group.rows.map((row) => (
          <div key={`${row.employee_id}-${row.name}`}
               className="d-flex align-items-center gap-2 px-2 py-1 border-bottom">
            <div className="min-w-0 flex-grow-1">
              <div className="text-truncate" style={{ fontSize: '0.74rem' }}>{row.name}</div>
              <div className="text-muted text-truncate" style={{ fontSize: '0.66rem' }}>
                {[row.employee_id, row.department].filter(Boolean).join(' · ')}
              </div>
            </div>
            <span className="font-monospace flex-shrink-0" style={{ fontSize: '0.7rem' }}>
              <Movement value={row.change} />
            </span>
          </div>
        ))}
      </div>
      {group.truncated > 0 && (
        <div className="px-2 py-1 text-muted border-top mt-auto" style={{ fontSize: '0.66rem' }}>
          {group.truncated} more. The comparison report has the full list.
        </div>
      )}
    </div>
  )
}

const ComparisonBand = ({
  widget, comparison, periods, payPeriod, comparePeriod, onComparePeriodChange, filters,
}) => {
  const { value: data } = useLastGood(comparison.data)
  const { run, busy, failure } = useReportDownload()
  const [expandedFamily, setExpandedFamily] = useState(null)

  const baseline = data?.baseline
  const against = data?.comparison
  const movement = data?.movement
  const reconciliation = data?.reconciliation

  // Offered only when BOTH sides resolve to exactly one run. The report compares
  // runs; a period holding two of them has no single id to send, and a button that
  // 400s on click is worse than no button.
  const runExport = useMemo(() => {
    const entry = (widget?.actions?.exports || [])
      .find((row) => row.path.includes('payroll-comparison'))
    if (!entry || !baseline?.run_id || !against?.run_id) return null
    return { entry, params: { payroll_run_id: baseline.run_id, compare_run_id: against.run_id } }
  }, [widget, baseline?.run_id, against?.run_id])

  /** Why the report is not offered, when it is not. Stated, not left blank. */
  const exportBlockedBecause = useMemo(() => {
    const offered = (widget?.actions?.exports || [])
      .some((row) => row.path.includes('payroll-comparison'))
    if (!offered || runExport || !baseline || !against) return null
    const many = [
      baseline.run_count > 1 ? baseline.name : null,
      against.run_count > 1 ? against.name : null,
    ].filter(Boolean)
    return many.length
      ? `The comparison report takes one payroll run per side, and ${many.join(' and ')} `
        + `${many.length > 1 ? 'hold' : 'holds'} more than one.`
      : null
  }, [widget, runExport, baseline, against])

  const familyRows = data?.deductions || []

  const departmentData = useMemo(
    () => (data?.by_department || [])
      .map((row) => ({ label: row.label, value: amount(row.change) })),
    [data],
  )

  const selectablePeriods = useMemo(
    // Newest first in a selector, oldest first in a chart: a list reads
    // most-recent-first, and `periods` arrives oldest-first for the trend.
    //
    // The period the page is already showing is dropped rather than disabled.
    // Comparing a period against itself is permitted by the provider — a shared
    // link can land on it — but it is never something to offer, and a greyed row
    // in a searchable list is a row the reader can still type their way onto.
    () => periodOptions(periods).filter((row) => row.id !== String(payPeriod)),
    [periods, payPeriod],
  )

  return (
    <Card className="mb-3">
      <CardBody>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-3 flex-wrap">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <IconifyIcon icon="solar:transfer-horizontal-broken" className="text-primary fs-20 flex-shrink-0" />
            <div className="min-w-0">
              <div className="fw-semibold" style={{ fontSize: '0.92rem' }}>
                Compare pay periods
              </div>
              <div className="text-muted text-truncate" style={{ fontSize: '0.72rem' }}>
                {baseline && against
                  ? `${baseline.name} against ${against.name}`
                  : 'What moved, and who accounts for it'}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap">
            {/* Only the RIGHT-hand period is chosen here. The left is whichever
                period the page as a whole is showing, set in the header — two
                period selectors in two places, one of which silently overrode the
                page heading, was the first version and it was unreadable.

                Searchable, and the same control as the header's, because they are
                the same kind of choice over the same list. Clearing it falls back
                to the previous period payroll was actually run in, which is what
                the provider does with an absent `compare_period`. */}
            <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
              <span className="text-muted text-nowrap" style={{ fontSize: '0.72rem' }}>
                Compare with
              </span>
              <div style={{ minWidth: 180, maxWidth: 240 }}>
                <UniversalSearchableDropdown
                  {...PERIOD_DROPDOWN}
                  name="compare_period"
                  options={selectablePeriods}
                  value={comparePeriod}
                  placeholder="Previous period with payroll"
                  emptyPlaceholder="No other period to compare with"
                  onChange={(event) => onComparePeriodChange(event.target.value)}
                />
              </div>
            </div>

            {runExport && (
              <span className="d-flex align-items-center gap-1">
                {(runExport.entry.formats || []).map((format) => (
                  <button
                    key={format}
                    type="button"
                    className="btn btn-sm btn-soft-secondary d-inline-flex align-items-center gap-1"
                    disabled={busy === `comparison:${format}`}
                    style={{ fontSize: '0.7rem' }}
                    title={`Download the payroll comparison report as ${FORMAT_LABEL[format]}`}
                    onClick={() => run(runExport.entry, format, filters, runExport.params,
                                       `comparison:${format}`)}>
                    <IconifyIcon icon={FORMAT_ICON[format] || 'solar:file-broken'} />
                    {FORMAT_LABEL[format] || format}
                  </button>
                ))}
              </span>
            )}
          </div>
        </div>

        {failure && (
          <div className="text-danger mb-2" style={{ fontSize: '0.72rem' }}>{failure}</div>
        )}

        <WidgetBoundary
          bare
          minHeight={240}
          status={comparison.status === 'loading' && data ? 'ready' : comparison.status}
          error={comparison.error}
          onRetry={comparison.refetch}
          isEmpty={comparison.status === 'ready' && Boolean(data) && !against}
          emptyMessage="Nothing to compare against yet"
          emptyHint={data?.reason
            || 'A comparison needs a second pay period that payroll has been run in.'}>
          <>
            {/* Same period on both sides is permitted -- a reader can land here
                from a link -- but it produces a table of zeroes, so it says so
                rather than letting the reader conclude nothing ever changes. */}
            {data?.same_period && (
              <div className="d-flex gap-2 mb-3 p-2 rounded-3 border border-info-subtle bg-info-subtle">
                <IconifyIcon icon="solar:info-circle-broken"
                             className="text-info-emphasis fs-16 flex-shrink-0" />
                <div style={{ fontSize: '0.74rem' }}>
                  Both sides are the same pay period, so every movement below is zero.
                  Choose a different period to compare with.
                </div>
              </div>
            )}

            {/* Every tile reports THIS period's figure with the movement against
                the comparison beneath it — the same direction as the KPI rail
                above, which is the whole point of `_delta`'s orientation. */}
            <Row className="g-2 mb-3">
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Net pay"
                  value={compact(movement?.net?.value)}
                  sub={baseline?.name || 'this period'}
                  icon="solar:hand-money-broken"
                  variant="success"
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Movement"
                  value={movement
                    ? `${amount(movement.net.change) >= 0 ? '+' : '−'}${compact(Math.abs(amount(movement.net.change)))}`
                    : '—'}
                  sub={movement?.net?.change_percent === null || movement?.net?.change_percent === undefined
                    ? 'nothing to compare against'
                    : `${percent(movement.net.change_percent)} on ${against?.name || 'the comparison'}`}
                  icon="solar:transfer-horizontal-broken"
                  variant={amount(movement?.net?.change) > 0 ? 'warning' : 'success'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Headcount"
                  value={movement
                    ? `${movement.employees.change > 0 ? '+' : ''}${movement.employees.change}`
                    : '—'}
                  sub={movement
                    ? `${movement.employees.compare_value} → ${movement.employees.value}`
                    : 'People paid'}
                  icon="solar:users-group-rounded-broken"
                  variant={movement?.employees?.change >= 0 ? 'info' : 'warning'}
                />
              </Col>
              <Col xs={6} lg={3}>
                <StatTile
                  compact
                  label="Per head"
                  value={compact(movement?.cost_per_employee?.value)}
                  sub={movement ? (
                    <DeltaBadge
                      delta={moneyDelta(
                        amount(movement.cost_per_employee.value),
                        amount(movement.cost_per_employee.compare_value),
                      )}
                      against={against?.name || 'comparison period'}
                    />
                  ) : 'Average gross'}
                  icon="solar:user-hand-up-broken"
                  variant="primary"
                />
              </Col>
            </Row>

            {/* The reconciliation, before the detail. This is the sentence the
                band exists to produce, and it is a signed sum rather than a
                proportion bar for one reason: additions and subtractions offset,
                so the three magnitudes are LARGER than the movement they explain.
                A bar of magnitudes captioned "movement explained" put the bigger
                number under the smaller one's name and read as a contradiction.
                The bar is still here, captioned as what it actually is — each
                group's share of the total movement in both directions. */}
            {reconciliation && (
              <div className="border rounded-3 p-2 mb-3">
                <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                  <IconifyIcon icon="solar:calculator-minimalistic-broken"
                               className="text-primary flex-shrink-0" style={{ width: 16, height: 16 }} />
                  <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>
                    What accounts for the {amount(reconciliation.net_change) >= 0 ? 'rise' : 'fall'}
                  </span>
                </div>

                <div className="table-responsive">
                  <Table size="sm" className="mb-2 align-middle" style={{ fontSize: '0.78rem' }}>
                    <tbody>
                      {(reconciliation.parts || []).map((part) => (
                        <tr key={part.key}>
                          <td style={{ width: 24 }}>
                            <IconifyIcon
                              icon={REASON_ICON[part.key]}
                              className={`text-${REASON_VARIANT[part.key]}`}
                              style={{ width: 14, height: 14 }}
                            />
                          </td>
                          <td className="fw-semibold">{part.label}</td>
                          <td className="text-muted text-end" style={{ fontSize: '0.72rem' }}>
                            {fmtInt(part.count)} {part.count === 1 ? 'person' : 'people'}
                          </td>
                          <td className="text-end" style={{ width: 130 }}>
                            {/* A rise in payroll cost is not automatically bad
                                news, but it IS the thing being explained, so the
                                additions are coloured as additions. */}
                            <Movement value={part.amount} />
                          </td>
                        </tr>
                      ))}
                      <tr className="border-top">
                        <td />
                        <td className="fw-bold">Net change</td>
                        <td className="text-muted text-end" style={{ fontSize: '0.72rem' }}>
                          {baseline?.name} vs {against?.name}
                        </td>
                        <td className="text-end fw-bold">
                          <Movement value={reconciliation.net_change} />
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </div>

                <RateBar
                  segments={(reconciliation.parts || [])
                    .filter((part) => amount(part.amount) !== 0)
                    .map((part) => ({
                      key: part.key,
                      label: `${part.label} (${part.count})`,
                      // Magnitudes: a bar cannot draw a negative. The signs are in
                      // the table directly above, and the caption below says this
                      // is the movement in both directions rather than the net.
                      value: Math.abs(amount(part.amount)),
                      color: { joined: '#22c55e', left: '#ef4444', changed: '#6366f1' }[part.key],
                    }))}
                  totalLabel="Total movement, both directions"
                  valueFormatter={money}
                  emptyText="Net pay is identical in both periods."
                />

                <div className={`mt-2 ${reconciliation.balances ? 'text-muted' : 'text-warning-emphasis fw-semibold'}`}
                     style={{ fontSize: '0.7rem', lineHeight: 1.5 }}>
                  {reconciliation.note}
                  {!reconciliation.balances && (
                    <> Unaccounted: {money(reconciliation.residual)}.</>
                  )}
                </div>
              </div>
            )}

            <Row className="g-3 mb-3">
              {/* The people, in three columns on a wide screen and stacked on a
                  phone. A group with nobody in it renders nothing rather than an
                  empty box captioned "0". */}
              {['joined', 'left', 'changed'].map((key) => (
                data?.people?.[key]?.count ? (
                  <Col xs={12} md={6} xl={4} key={key}>
                    <PeopleGroup group={data.people[key]} groupKey={key} />
                  </Col>
                ) : null
              ))}
            </Row>

            {data?.people?.basis && (
              <div className="text-muted mb-3" style={{ fontSize: '0.7rem' }}>
                {data.people.basis}
              </div>
            )}

            <Row className="g-3">
              <Col xs={12} xl={7}>
                <div className="border rounded-3 h-100">
                  <div className="d-flex align-items-center gap-2 px-2 py-2 border-bottom">
                    <IconifyIcon icon="solar:sort-vertical-broken" className="text-primary"
                                 style={{ width: 16, height: 16 }} />
                    <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>
                      Movement by component
                    </span>
                  </div>

                  <div className="table-responsive">
                    <Table size="sm" className="mb-0 align-middle" style={{ fontSize: '0.76rem' }}>
                      <thead>
                        <tr className="text-muted">
                          <th>Component</th>
                          {/* This period first: the page's subject, then what it
                              is measured against, then the difference. Reads
                              left-to-right in the same direction the arithmetic
                              runs. */}
                          <th className="text-end text-nowrap">{baseline?.name || 'This period'}</th>
                          <th className="text-end text-nowrap">{against?.name || 'Comparison'}</th>
                          <th className="text-end">Movement</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(movement?.components || []).map((row) => (
                          <tr key={row.key}>
                            <td className="fw-semibold">{row.label}</td>
                            <td className="text-end font-monospace">{money(row.value)}</td>
                            <td className="text-end font-monospace">{money(row.compare_value)}</td>
                            <td className="text-end">
                              {/* Deductions going UP is not good news for the
                                  people being paid, and the colour says so. */}
                              <Movement
                                value={row.change}
                                higherIsBetter={row.key !== 'deductions'}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>

                  {familyRows.length > 0 && (
                    <>
                      <div className="d-flex align-items-center gap-2 px-2 py-2 border-top border-bottom">
                        <IconifyIcon icon="solar:minus-circle-broken" className="text-warning"
                                     style={{ width: 16, height: 16 }} />
                        <span className="fw-semibold" style={{ fontSize: '0.8rem' }}>
                          Deduction families
                        </span>
                        <span className="text-muted d-none d-sm-inline ms-auto"
                              style={{ fontSize: '0.66rem' }}>
                          in the order payroll applies them
                        </span>
                      </div>
                      <div className="table-responsive">
                        <Table size="sm" hover className="mb-0 align-middle" style={{ fontSize: '0.76rem' }}>
                          <tbody>
                            {familyRows.map((family) => {
                              const open = expandedFamily === family.family
                              return [
                                <tr key={family.family}
                                    role={family.items?.length ? 'button' : undefined}
                                    onClick={family.items?.length
                                      ? () => setExpandedFamily(open ? null : family.family)
                                      : undefined}>
                                  <td className="fw-semibold">
                                    {family.items?.length > 0 && (
                                      <IconifyIcon
                                        icon={open ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-right-broken'}
                                        className="text-muted me-1"
                                        style={{ width: 12, height: 12 }}
                                      />
                                    )}
                                    {family.label}
                                  </td>
                                  <td className="text-end font-monospace">{money(family.value)}</td>
                                  <td className="text-end font-monospace">{money(family.compare_value)}</td>
                                  <td className="text-end">
                                    <Movement value={family.change} higherIsBetter={false} />
                                  </td>
                                </tr>,
                                ...(open ? (family.items || []).map((item) => (
                                  <tr key={`${family.family}-${item.label}`} className="table-active">
                                    <td className="ps-4 text-body-secondary text-truncate"
                                        style={{ fontSize: '0.72rem', maxWidth: 200 }}>
                                      {item.label}
                                    </td>
                                    <td className="text-end font-monospace text-body-secondary"
                                        style={{ fontSize: '0.72rem' }}>
                                      {money(item.value)}
                                    </td>
                                    <td className="text-end font-monospace text-body-secondary"
                                        style={{ fontSize: '0.72rem' }}>
                                      {money(item.compare_value)}
                                    </td>
                                    <td className="text-end" style={{ fontSize: '0.72rem' }}>
                                      <Movement value={item.change} higherIsBetter={false} />
                                    </td>
                                  </tr>
                                )) : []),
                              ]
                            })}
                          </tbody>
                        </Table>
                      </div>
                    </>
                  )}
                </div>
              </Col>

              <Col xs={12} xl={5}>
                <RankedBarChart
                  title="Net pay movement by department"
                  icon="solar:buildings-2-broken"
                  data={departmentData}
                  color="#6366f1"
                  height={300}
                  valueFormatter={money}
                  // A department that shrank is exactly what the reader is looking
                  // for; dropping negatives would empty the chart on the half of
                  // the answer that matters.
                  allowNegative
                  emptyText="No departmental movement between these periods."
                />
              </Col>
            </Row>

            {(data?.basis || exportBlockedBecause) && (
              <div className="text-muted mt-3" style={{ fontSize: '0.7rem', lineHeight: 1.5 }}>
                {data?.basis}
                {exportBlockedBecause && <> {exportBlockedBecause}</>}
              </div>
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

export default ComparisonBand
