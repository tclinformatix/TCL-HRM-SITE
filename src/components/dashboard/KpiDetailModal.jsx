'use client'

import Link from 'next/link'
import { Badge } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import AppModal from '@/components/ui/AppModal'
import RateBar from './RateBar'
import DeltaBadge from './DeltaBadge'
import { fmtInt } from './dashboardHelpers'

/**
 * The full story behind one KPI tile.
 *
 * Every tile on the rail is now a control. Some of them have a page that IS the
 * answer -- Headcount opens the employee list, Absent opens the attendance
 * records -- and those navigate. The rest do not: "net change" and "late" are
 * derived figures with no page of their own, and until this existed clicking
 * them did nothing at all, which taught readers that the whole rail was inert.
 *
 * So a tile without a destination opens this instead, and it answers the three
 * questions a number on a dashboard actually raises:
 *
 *   1. **What is it made of?** The `segments` bar and the `stats` grid break the
 *      headline into the parts that add up to it.
 *   2. **Where did it come from?** `method` states the arithmetic in a sentence.
 *      A figure whose definition is only in a backend docstring is a figure
 *      people argue about in meetings.
 *   3. **What do I do about it?** `actions` are real links into the modules that
 *      can change the number, so the modal is a junction rather than a dead end.
 *
 * `people` is the list form of the same idea. "12 joiners" is a number; the
 * twelve names are the onboarding list, and they are already on the wire --
 * `WorkforceSummaryProvider` sends a capped sample with every summary. `capped`
 * says when the sample is a sample, because a modal that shows 25 of 60 names
 * without saying so is worse than one that shows none.
 *
 * Presentational. It holds no query: everything it draws was fetched by the band
 * that owns the tile.
 *
 * @param {object}   spec              `null` closes the modal
 * @param {string}   spec.label
 * @param {string}   spec.value        the headline, already formatted
 * @param {string}   [spec.icon]
 * @param {string}   [spec.variant]    bootstrap colour
 * @param {string}   [spec.caption]
 * @param {object}   [spec.delta]      from `hrAnalytics.delta()`
 * @param {Array}    [spec.stats]      `[{label, value, hint}]`
 * @param {Array}    [spec.segments]   `[{key, label, value, color}]` for `RateBar`
 * @param {Array}    [spec.people]     `[{employee_id, name, department, ...}]`
 * @param {string}   [spec.peopleLabel]
 * @param {number}   [spec.capped]     how many more exist than are listed
 * @param {string}   [spec.method]     how the figure is computed
 * @param {string}   [spec.warning]    a caveat that changes how it should be read
 * @param {Array}    [spec.actions]    `[{label, href, icon, variant}]`
 * @param {function} onHide
 */
const PersonRow = ({ person }) => (
  <div className="d-flex align-items-center gap-3 px-3 py-2 border-bottom">
    <div className="min-w-0 flex-grow-1">
      <div className="fw-semibold text-truncate" style={{ fontSize: '0.82rem' }}>
        {person.name}
      </div>
      <div className="text-muted text-truncate" style={{ fontSize: '0.7rem' }}>
        {[person.employee_id, person.designation, person.department]
          .filter(Boolean).join(' · ')}
      </div>
    </div>
    {(person.joined_on || person.left_on) && (
      <span className="text-muted flex-shrink-0" style={{ fontSize: '0.7rem' }}>
        {person.left_on || person.joined_on}
      </span>
    )}
  </div>
)

const Stat = ({ label, value, hint }) => (
  <div className="px-2 py-2 rounded-3 border" title={hint}>
    <div className="text-muted text-uppercase fw-semibold text-truncate"
         style={{ fontSize: '0.6rem', letterSpacing: '0.05em' }}>
      {label}
    </div>
    <div className="fw-bold" style={{ fontSize: '1rem', lineHeight: 1.2 }}>
      {value ?? '—'}
    </div>
  </div>
)

const KpiDetailModal = ({ spec, onHide }) => {
  if (!spec) return null
  const variant = spec.variant || 'primary'

  return (
    <AppModal
      show
      onHide={onHide}
      size="lg"
      backdrop={true}
      headerClassName="border-bottom py-2"
      bodyClassName="pt-3"
      titleClassName="d-flex align-items-center gap-2"
      title={
        <>
          <span
            className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 34,
height: 34,
borderRadius: 10,
              background: `rgba(var(--bs-${variant}-rgb), 0.12)`,
            }}>
            <IconifyIcon icon={spec.icon || 'solar:chart-square-broken'}
                         className={`text-${variant}`} style={{ width: 18, height: 18 }} />
          </span>
          <span>
            <span className="d-block fw-semibold" style={{ fontSize: '0.92rem' }}>
              {spec.label}
            </span>
            {spec.caption && (
              <span className="d-block text-muted" style={{ fontSize: '0.72rem' }}>
                {spec.caption}
              </span>
            )}
          </span>
        </>
      }
      showFooter={Boolean(spec.actions?.length)}
      footerClassName="border-top py-2 justify-content-start flex-wrap gap-2"
      footer={
        spec.actions?.length > 0
          ? spec.actions.map((action) => (
              <AppButton
                key={action.label}
                as={Link}
                href={action.href}
                variant={action.variant || 'soft-primary'}
                icon={action.icon || 'solar:arrow-right-up-broken'}>
                {action.label}
              </AppButton>
            ))
          : null
      }
    >
        <div className="d-flex align-items-baseline gap-2 flex-wrap mb-3">
          <span className={`fw-bold text-${variant}-emphasis`}
                style={{ fontSize: '2rem', lineHeight: 1, letterSpacing: '-0.02em' }}>
            {spec.value ?? '—'}
          </span>
          <DeltaBadge delta={spec.delta} />
        </div>

        {spec.warning && (
          <div className="d-flex align-items-start gap-2 px-2 py-2 mb-3 rounded-3 bg-warning-subtle text-warning-emphasis">
            <IconifyIcon icon="solar:info-circle-bold" className="fs-16 mt-1 flex-shrink-0" />
            <div style={{ fontSize: '0.76rem' }}>{spec.warning}</div>
          </div>
        )}

        {spec.stats?.length > 0 && (
          <div className="d-grid gap-2 mb-3"
               style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
            {spec.stats.map((stat) => <Stat key={stat.label} {...stat} />)}
          </div>
        )}

        {spec.segments?.length > 0 && (
          <div className="mb-3">
            <RateBar
              title={spec.segmentsTitle || 'What it is made of'}
              icon="solar:chart-square-broken"
              segments={spec.segments}
              totalLabel={spec.segmentsTotalLabel || 'Total'}
              valueFormatter={spec.segmentsFormatter || fmtInt}
              emptyText="Nothing to break down."
            />
          </div>
        )}

        {spec.people?.length > 0 && (
          <div className="border rounded-3 mb-3">
            <div className="d-flex align-items-center gap-2 px-3 py-2 border-bottom">
              <IconifyIcon icon="solar:users-group-rounded-broken" className={`text-${variant}`} />
              <span className="fw-semibold" style={{ fontSize: '0.82rem' }}>
                {spec.peopleLabel || 'Who'}
              </span>
              <Badge bg={`${variant}-subtle`} text={`${variant}-emphasis`}>
                {spec.people.length}
              </Badge>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto' }}>
              {spec.people.map((person) => (
                <PersonRow key={`${person.employee_id}-${person.joined_on || person.left_on || ''}`}
                           person={person} />
              ))}
            </div>
            {spec.capped > 0 && (
              <div className="px-3 py-2 text-muted border-top" style={{ fontSize: '0.7rem' }}>
                {spec.capped} more not listed. Download the report for the full set.
              </div>
            )}
          </div>
        )}

        {spec.method && (
          <div className="d-flex align-items-start gap-2 text-muted" style={{ fontSize: '0.72rem' }}>
            <IconifyIcon icon="solar:calculator-minimalistic-broken" className="mt-1 flex-shrink-0" />
            <span>{spec.method}</span>
          </div>
        )}
    </AppModal>
  )
}

export default KpiDetailModal
