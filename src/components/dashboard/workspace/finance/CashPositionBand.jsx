'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import BarList from '@/components/dashboard/BarList'
import RateBar from '@/components/dashboard/RateBar'
import StatTile from '@/components/dashboard/StatTile'
import { fmtCompact, useLastGood } from '@/components/dashboard/dashboardHelpers'
import WidgetBoundary from '../WidgetBoundary'
import NotConfigured from './NotConfigured'
import { amount } from './financeAnalytics'
import { MONEY_COLORS } from './financeVisuals'
import { cashLink, configLink } from './financeLinks'

/**
 * How much cash there is and which accounts hold it — the column beside the
 * KPI rail.
 *
 * The highest thing on the page after the numbers themselves, because it is the
 * only question here with a deadline: a profit figure can wait a day, a payment
 * that bounces cannot.
 *
 * ## Why this is two lists and not one chart
 *
 * Two charts were tried here and both failed the same way. A donut cannot draw
 * a negative slice, so `StatusDonut` silently dropped every overdrawn account —
 * the ring read "in credit 32.3M" directly beneath an Available tile reading
 * -1.1B, and a billion of overdraft was simply missing from the picture. A
 * signed bar chart drew them, and then one account at -1,050,000,000 flattened
 * the other twelve — which run from 20M down to 1,057 — into invisible slivers
 * with their labels colliding.
 *
 * Neither is a chart-type problem. These balances span four orders of magnitude
 * AND change sign, and no single axis carries that. So the shared axis goes:
 * overdrafts and credit balances are different questions, and each gets a
 * `BarList` normalised to its own largest member. Proportion within a group is
 * readable and useful; proportion across the two would only ever have said "one
 * of these is much bigger", which the group totals say in words.
 *
 * ## Outstanding cheques are shown and not subtracted
 *
 * Under the direct method, issuing a cheque already credits the bank account,
 * so uncleared cheques are ALREADY out of the GL balance. Deducting them again
 * would double-count. The figure appears as a reconciliation memo with that
 * said beside it, because a treasurer who sees the number and not the
 * explanation will do the subtraction themselves.
 */

const money = (value) => (value === null ? '—' : fmtCompact(value))

/**
 * Accounts named per group before the remainder is rolled into one row.
 *
 * Five, not ten. Even inside a single group these balances span four orders of
 * magnitude, so a longer list is a long list of invisible stubs. Five keeps the
 * visible spread to roughly 30:1, where the smallest bar is still a bar.
 */
const RANKED_ACCOUNTS = 5

/** Longest axis label the narrow column can carry without wrapping. */
const LABEL_CHARS = 20

/**
 * A bank account named short enough for a list row.
 *
 * The backend's label is `"{bank} · {account name}"`, and on this company that
 * runs to 110 characters — "Modhumoti Bank Ltd. · M.M.Builders and Engineers
 * Ltd And Infratech Constructions Company And Tanvir Constructions Ltd.(JV)".
 *
 * So the bank is kept, the account name is dropped, and where one bank holds
 * several accounts the last four digits of the number distinguish them. The
 * full string stays in the row's `title`, and the whole list is one click away
 * under Manage.
 */
const shortAccountLabel = (row, banksSeen) => {
  const [bank = '', account = ''] = String(row.label || '').split(' · ')
  const stem = (bank || account || 'Bank account').trim()
  const clipped = stem.length > LABEL_CHARS ? `${stem.slice(0, LABEL_CHARS - 1)}…` : stem
  if (banksSeen.get(stem) > 1) {
    const digits = String(row.account_number || '').replace(/\D/g, '')
    if (digits) return `${clipped} ⋯${digits.slice(-4)}`
  }
  return clipped
}

/**
 * One scale's worth of accounts, under a heading that carries its total.
 *
 * The heading is doing real work: because each list is normalised to its own
 * largest member, the bars say nothing about how the two groups compare. The
 * totals in the headings are where that comparison lives.
 */
const AccountGroup = ({ title, count, total, tone, rows }) => (
  <div className="mt-3">
    <div className="d-flex align-items-baseline justify-content-between gap-2 mb-2">
      <span className="text-muted text-uppercase fw-semibold text-truncate"
            style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
        {title} · {count}
      </span>
      <span className={`fw-bold text-${tone}-emphasis flex-shrink-0 font-monospace`}
            style={{ fontSize: '0.76rem' }}>
        {money(total)}
      </span>
    </div>
    <BarList
      rows={rows}
      color={tone === 'danger' ? '#ef4444' : MONEY_COLORS.income}
      valueFormatter={fmtCompact}
    />
  </div>
)

/** Whether the caller was granted the cash-position widget at all. */
export const hasCashPosition = (widgets) => Boolean(widgets['finance.cash_position'])

const CashPositionBand = ({ query, companyId }) => {
  const { value } = useLastGood(query.data)
  const rows = value?.rows || []
  const totals = value?.totals || {}

  const { overdrawn, credit } = useMemo(() => {
    const banksSeen = new Map()
    rows.forEach((row) => {
      const bank = String(row.label || '').split(' · ')[0].trim()
      banksSeen.set(bank, (banksSeen.get(bank) || 0) + 1)
    })

    const group = (predicate) => {
      const members = rows
        .map((row) => ({ ...row, amount: amount(row.value) ?? 0 }))
        .filter((row) => predicate(row.amount))
        .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))

      const named = members.slice(0, RANKED_ACCOUNTS)
      const tail = members.slice(RANKED_ACCOUNTS)

      const list = named.map((row) => ({
        key: row.key,
        label: shortAccountLabel(row, banksSeen),
        value: row.amount,
      }))

      // Rolled up rather than dropped, so each list still adds to its group
      // total instead of to a subset of it.
      if (tail.length) {
        list.push({
          key: 'others',
          label: `${tail.length} smaller account${tail.length === 1 ? '' : 's'}`,
          value: tail.reduce((sum, row) => sum + row.amount, 0),
        })
      }

      return {
        list,
        count: members.length,
        total: members.reduce((sum, row) => sum + row.amount, 0),
      }
    }

    return {
      overdrawn: group((value_) => value_ < 0),
      credit: group((value_) => value_ > 0),
    }
  }, [rows])

  const available = amount(totals.available)
  const restricted = amount(totals.restricted)
  const gl = amount(totals.gl_balance)
  const cheques = amount(totals.outstanding_cheques)

  return (
    <Card className="h-100 mb-0">
      <CardBody className="d-flex flex-column">
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div style={{ minWidth: 0 }}>
            <div className="fw-semibold text-truncate" style={{ fontSize: '0.9rem' }}>
              Cash position
            </div>
            <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
              Available as at {value?.as_of || 'today'}
            </div>
          </div>
          <Link href={cashLink()} className="text-decoration-none flex-shrink-0"
                style={{ fontSize: '0.72rem' }}>
            Manage →
          </Link>
        </div>

        <WidgetBoundary
          bare
          minHeight={200}
          status={query.status}
          error={query.error}
          onRetry={query.refetch}>
          {value?.available === false ? (
            <NotConfigured
              title="No cash position to read"
              reason={value.reason}
              href={configLink(companyId)}
            />
          ) : (
            <>
              <Row className="g-2">
                <Col xs={6}>
                  <StatTile
                    compact
                    label="Available"
                    value={money(available)}
                    sub="GL less restricted"
                    icon="solar:wallet-money-broken"
                    variant={available < 0 ? 'danger' : 'success'}
                  />
                </Col>
                <Col xs={6}>
                  <StatTile
                    compact
                    label="Restricted"
                    value={money(restricted)}
                    sub="Tagged, not spendable"
                    icon="solar:lock-keyhole-broken"
                    variant={restricted > 0 ? 'warning' : 'secondary'}
                  />
                </Col>
              </Row>

              {gl > 0 && (
                <div className="mt-2">
                  <RateBar
                    segments={[
                      {
                        key: 'available',
                        label: 'Available',
                        value: available,
                        color: MONEY_COLORS.income,
                      },
                      {
                        key: 'restricted',
                        label: 'Restricted',
                        value: restricted,
                        color: '#f59e0b',
                      },
                    ]}
                    valueFormatter={fmtCompact}
                  />
                </div>
              )}

              {/* Overdrafts first: it is the shorter list and the urgent one. */}
              {overdrawn.count > 0 && (
                <AccountGroup
                  title="Overdrawn"
                  count={overdrawn.count}
                  total={overdrawn.total}
                  tone="danger"
                  rows={overdrawn.list}
                />
              )}

              {credit.count > 0 && (
                <AccountGroup
                  title="In credit"
                  count={credit.count}
                  total={credit.total}
                  tone="success"
                  rows={credit.list}
                />
              )}

              {/* One footnote block, not three stacked callouts. Each of these
                  is a caveat on the figures above and none is a finding; three
                  bordered panels made the card 160px taller and gave a
                  reconciliation memo the same weight as an overdraft. */}
              <Footnotes
                twoScales={overdrawn.count > 0 && credit.count > 0}
                concentrated={value?.concentrated}
                concentrationPct={value?.concentration_pct}
                concentrationAccount={value?.concentration_account}
                cheques={cheques}
              />
            </>
          )}
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const Footnotes = ({
  twoScales, concentrated, concentrationPct, concentrationAccount, cheques,
}) => {
  const notes = []

  if (twoScales) {
    notes.push(
      'Each list is scaled to its own largest account, so bar lengths compare '
      + 'within a list and not across the two.',
    )
  }
  if (concentrated) {
    notes.push(
      `${Math.round(concentrationPct)}% of available cash sits in `
      + `${concentrationAccount || 'one account'}.`,
    )
  }
  if (cheques > 0) {
    notes.push(
      `${money(cheques)} of cheques are issued and uncleared. Issuing one already `
      + 'credited the bank account, so this is a reconciliation memo and is not '
      + 'deducted above.',
    )
  }

  if (!notes.length) return null

  return (
    <div className="d-flex gap-2 mt-auto pt-3 text-muted"
         style={{ fontSize: '0.66rem', lineHeight: 1.45 }}>
      <IconifyIcon icon="solar:info-circle-broken"
                   className="flex-shrink-0 mt-1"
                   style={{ width: 12, height: 12 }} />
      <div>{notes.join(' ')}</div>
    </div>
  )
}

export default CashPositionBand
