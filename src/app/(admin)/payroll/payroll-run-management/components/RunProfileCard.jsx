'use client'

import { Card, CardBody } from 'react-bootstrap'
import StatusBadge from '@/components/ui/StatusBadge'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import formatDate from '@/utils/formatDate'

/**
 * Everything about the run that is not money, in one card: what it is, who prepared it,
 * what it was told to include, and when each step happened. Four stacked cards of
 * label/value pairs said the same in twice the height.
 */

const SETTINGS = [
  ['include_overtime', 'Overtime'],
  ['include_bonuses', 'Bonuses'],
  ['include_loans', 'Loans'],
  ['include_advances', 'Advances'],
  ['override_rebate_requirement', 'Rebate override'],
  ['skip_loan_for_employee', 'Loan skips'],
]

const Section = ({ icon, title, children, className = '' }) => (
  <div className={className}>
    <div className="d-flex align-items-center gap-1 text-muted fs-11 fw-semibold text-uppercase mb-2"
      style={{ letterSpacing: '0.06em' }}>
      <IconifyIcon icon={icon} className="fs-14" />
      {title}
    </div>
    {children}
  </div>
)

const Fact = ({ icon, label, children }) => (
  <div className="d-flex align-items-center gap-2 min-w-0">
    <span className="d-inline-flex align-items-center justify-content-center rounded-3 bg-primary-subtle text-primary flex-shrink-0"
      style={{ width: 34, height: 34 }}>
      <IconifyIcon icon={icon} className="fs-18" />
    </span>
    <div className="min-w-0">
      <div className="fs-11 text-muted">{label}</div>
      <div className="fs-13 fw-semibold text-body text-truncate">{children}</div>
    </div>
  </div>
)

const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2)
  .map((part) => part[0].toUpperCase()).join('')

const RunProfileCard = ({ details, locations = [], onShowLocations }) => {
  const creator = details?.created_by_info || {}
  const steps = [
    ['Created', details?.created_at, 'solar:add-circle-broken'],
    ['Calculation started', details?.calculation_started_at, 'solar:play-circle-broken'],
    ['Calculated', details?.calculation_completed_at, 'solar:calculator-broken'],
    ['Approved', details?.approved_at, 'solar:shield-check-broken'],
    ['Last updated', details?.updated_at, 'solar:refresh-circle-broken'],
  ]

  return (
    <Card className="border-0 shadow-sm h-100">
      <CardBody className="d-flex flex-column gap-4">
        {/* What it is */}
        <div className="row g-3">
          <div className="col-sm-6 col-xl-3">
            <Fact icon="solar:buildings-2-broken" label="Company">{details?.company_name || '—'}</Fact>
          </div>
          <div className="col-sm-6 col-xl-3">
            <Fact icon="solar:calendar-broken" label="Pay period">{details?.pay_period_name || '—'}</Fact>
          </div>
          <div className="col-sm-6 col-xl-3">
            <Fact icon="solar:users-group-rounded-broken" label="Employees">{details?.total_employees ?? '—'}</Fact>
          </div>
          <div className="col-sm-6 col-xl-3">
            <Fact icon="solar:flag-broken" label="Status">
              <StatusBadge value={details?.status} status_display={details?.status_display} />
            </Fact>
          </div>
        </div>

        <Section icon="solar:map-point-broken" title={`Locations · ${locations.length}`}>
          <div className="d-flex flex-wrap gap-1">
            {locations.length === 0 && <span className="text-muted fs-13">None assigned</span>}
            {locations.slice(0, 6).map((name) => (
              <span key={name} className="badge rounded-pill bg-info-subtle text-info fw-medium fs-12 px-2 py-1">
                {name}
              </span>
            ))}
            {locations.length > 6 && (
              <button type="button" onClick={onShowLocations}
                className="badge rounded-pill border border-info text-info bg-transparent fw-medium fs-12 px-2 py-1">
                +{locations.length - 6} more
              </button>
            )}
          </div>
        </Section>

        <div className="row g-4">
          {/* Who prepared it */}
          <Section icon="solar:user-id-broken" title="Prepared by" className="col-md-5">
            {creator.employee_full_name ? (
              <div className="d-flex align-items-center gap-2">
                <span className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-semibold flex-shrink-0"
                  style={{ width: 40, height: 40 }}>
                  {initials(creator.employee_full_name)}
                </span>
                <div className="min-w-0">
                  <div className="fw-semibold text-body text-truncate">{creator.employee_full_name}</div>
                  <div className="fs-12 text-muted text-truncate">
                    {[creator.employee_designation, creator.employee_department].filter(Boolean).join(' · ')}
                  </div>
                  <div className="fs-11 font-monospace text-muted">{creator.employee_id}</div>
                </div>
              </div>
            ) : <span className="text-muted fs-13">Not recorded</span>}
          </Section>

          {/* What it was told to include */}
          <Section icon="solar:settings-broken" title="Included in this run" className="col-md-7">
            <div className="d-flex flex-wrap gap-1">
              {SETTINGS.map(([key, label]) => {
                const on = Boolean(details?.[key])
                return (
                  <span key={key}
                    className={`badge rounded-pill fw-medium fs-12 px-2 py-1 d-inline-flex align-items-center gap-1 ${
                      on ? 'bg-success-subtle text-success' : 'bg-body-secondary text-muted'}`}>
                    <IconifyIcon icon={on ? 'solar:check-circle-bold' : 'solar:close-circle-broken'} />
                    {label}
                  </span>
                )
              })}
            </div>
          </Section>
        </div>

        {/* When each step happened */}
        <Section icon="solar:history-broken" title="Timeline">
          <div className="d-flex flex-wrap flex-md-nowrap position-relative">
            {steps.map(([label, when, icon], index) => {
              const done = Boolean(when)
              return (
                <div key={label} className="flex-fill text-center position-relative px-1" style={{ minWidth: 110 }}>
                  {index > 0 && (
                    <span className={`position-absolute d-none d-md-block ${done ? 'bg-success' : 'bg-body-secondary'}`}
                      style={{ height: 2, top: 15, right: '50%', width: '100%', zIndex: 0 }} />
                  )}
                  <span className={`position-relative d-inline-flex align-items-center justify-content-center rounded-circle ${
                    done ? 'bg-success text-white' : 'bg-body-secondary text-muted'}`}
                    style={{ width: 32, height: 32, zIndex: 1 }}>
                    <IconifyIcon icon={icon} className="fs-16" />
                  </span>
                  <div className="fs-12 fw-semibold mt-1 text-body">{label}</div>
                  <div className="fs-11 text-muted">{formatDate(when, '—')}</div>
                </div>
              )
            })}
          </div>
        </Section>
      </CardBody>
    </Card>
  )
}

export default RunProfileCard
