'use client'

import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, CardBody, Col, Form, Row } from 'react-bootstrap'
import GlobalDropdown from '@/components/form/GlobalDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import StatTile from '@/components/dashboard/StatTile'
import RankedBarChart from '@/components/dashboard/RankedBarChart'
import { fmtAmount, fmtCompact } from '@/components/dashboard/dashboardHelpers'
import useDashboardQuery from '@/hooks/useDashboardQuery'
import WidgetBoundary from '../WidgetBoundary'
import useErpScope from '../useErpScope'

/**
 * Project Management, over ERP's planning & forecasting cockpit.
 *
 * This is the first tab served by the other host, and two things about it are
 * unlike every HRM tab.
 *
 * **Identifiers are translated before anything is fetched.** The shell selects a
 * company by HRM's integer id; ERP scopes on a UUID. `useErpScope` resolves one
 * to the other and nothing here calls ERP until it has, because the untranslated
 * id does not return less data -- it returns `400 You do not have access to this
 * company`.
 *
 * **A project must be chosen.** Five of the six cockpit endpoints resolve a
 * single scope and raise `scope (scope_ref) is required.` without one. They are
 * drill-downs, not portfolio tiles, so this tab leads with a project selector
 * rather than pretending the cockpit is a portfolio view.
 *
 * ## On the empty figures
 *
 * The cockpit assembles a snapshot on demand, so it answers for any real project
 * -- but every KPI is computed from `ProjectPlanningProfile`, schedule tasks and
 * budget links. Where a deployment has projects but has not started using the
 * planning module, the engine returns a complete, well-formed bundle of nulls.
 * That is not an error and it is not zero: it is "not planned yet", and the
 * banner says so once at the top rather than leaving a reader to infer it from a
 * grid of dashes. Reporting those nulls as zeroes would be the invention this
 * codebase keeps being bitten by.
 */

const money = (value) => (value === null || value === undefined ? '—' : fmtAmount(Number(value)))
const compact = (value) => (value === null || value === undefined ? '—' : fmtCompact(Number(value)))
const ratio = (value) => (value === null || value === undefined ? '—' : Number(value).toFixed(2))
const days = (value) => (value === null || value === undefined ? '—' : `${Number(value)}d`)

const HEALTH_VARIANT = {
  green: 'success', amber: 'warning', red: 'danger', unknown: 'secondary',
}

/** SPI/CPI read as 1.0 = on plan; below is behind/over, above is ahead/under. */
const indexVariant = (value) => {
  if (value === null || value === undefined) return 'secondary'
  if (value >= 1) return 'success'
  if (value >= 0.9) return 'warning'
  return 'danger'
}

const ProjectPicker = ({ erpCompany, value, onChange }) => {
  const { data, status } = useDashboardQuery({
    endpoint: '/api/project-management/projects/fetch-projects/',
    service: 'erp',
    // 200 is above the page size the list uses, so this is one request rather
    // than a paginated crawl; a company with more projects than that needs a
    // search box, not a longer dropdown.
    params: { company_id: erpCompany, page_size: 200 },
    enabled: Boolean(erpCompany),
    refreshSeconds: 900,
  })

  const projects = data?.results || []

  useEffect(() => {
    // Pick the first project once, so the tab shows something rather than five
    // "choose a project" prompts. Only when nothing is chosen -- re-selecting on
    // every render would fight the user's own choice.
    if (!value && projects.length) onChange(projects[0].project_code)
  }, [projects, value, onChange])

  return (
    <Form.Group className="d-flex align-items-center gap-2">
      <Form.Label className="mb-0 text-muted" style={{ fontSize: '0.74rem' }}>Project</Form.Label>
      <div style={{ width: 320 }}>
        <GlobalDropdown
          options={projects.map((row) => ({
            value: String(row.project_code),
            label: `${row.project_name} · ${row.project_code}`,
          }))}
          value={value || null}
          disabled={status === 'loading' || !projects.length}
          placeholder="No projects"
          onChange={(val) => val && onChange(val)}
          showLabel={false}
          isClearable={false}
          size="sm"
        />
      </div>
    </Form.Group>
  )
}

/** One cockpit call. Every scope widget shares the shape, so it is fetched once here. */
const useCockpit = (path, projectCode, refreshSeconds) =>
  useDashboardQuery({
    endpoint: path,
    service: 'erp',
    params: { scope_level: 'project', scope_ref: projectCode },
    enabled: Boolean(projectCode),
    refreshSeconds,
  })

const PortfolioHealth = ({ widget, erpCompany }) => {
  const { data, status, error, refetch } = useDashboardQuery({
    endpoint: '/api/project-management/dashboard/cockpit/portfolio-health/',
    service: 'erp',
    params: { company_id: erpCompany },
    enabled: Boolean(erpCompany),
    refreshSeconds: widget?.refresh_seconds || 300,
  })

  const portfolios = data?.portfolios || []

  return (
    <WidgetBoundary
      status={status}
      error={error}
      minHeight={120}
      onRetry={refetch}
      isEmpty={status === 'ready' && !portfolios.length}
      emptyMessage="No portfolios defined"
      emptyHint="Portfolio health rolls up projects grouped into a portfolio. None have been created for this company.">
      <Row className="g-2">
        {portfolios.map((row) => (
          <Col xs={6} lg={3} key={row.portfolio_id}>
            <StatTile
              label={row.name}
              value={(row.health || 'unknown').toUpperCase()}
              sub={`As at ${row.as_of_date}`}
              icon="solar:pie-chart-2-broken"
              variant={HEALTH_VARIANT[row.health] || 'secondary'}
            />
          </Col>
        ))}
      </Row>
    </WidgetBoundary>
  )
}

const KpiCards = ({ widget, projectCode, onCoverage }) => {
  const { data, status, error, refetch } = useCockpit(
    '/api/project-management/dashboard/cockpit/kpis/', projectCode,
    widget?.refresh_seconds || 300,
  )

  const kpis = data?.kpis || {}
  const schedule = kpis.schedule || {}
  const cost = kpis.cost || {}

  // "Planned" means the engine produced at least one figure. Reported upwards so
  // the banner can say it once instead of every tile saying it separately.
  const anyValue = useMemo(() => {
    const values = [...Object.values(schedule), ...Object.values(cost)]
    return values.some((value) => value !== null && value !== undefined)
  }, [schedule, cost])

  useEffect(() => {
    if (status === 'ready') onCoverage(anyValue)
  }, [status, anyValue, onCoverage])

  return (
    <WidgetBoundary status={status} error={error} minHeight={110} onRetry={refetch}>
      <Row className="g-2">
        <Col xs={6} lg={3}>
          <StatTile
            label="Schedule (SPI)"
            value={ratio(schedule.spi)}
            sub={schedule.sv_days === null || schedule.sv_days === undefined
              ? 'No schedule variance'
              : `${days(schedule.sv_days)} variance`}
            icon="solar:calendar-broken"
            variant={indexVariant(schedule.spi)}
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Cost (CPI)"
            value={ratio(cost.cpi)}
            sub={cost.cv === null || cost.cv === undefined ? 'No cost variance' : `${money(cost.cv)} variance`}
            icon="solar:dollar-minimalistic-broken"
            variant={indexVariant(cost.cpi)}
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Budget (BAC)"
            value={compact(cost.bac)}
            sub={`EAC ${compact(cost.eac)}`}
            icon="solar:wallet-broken"
            variant="primary"
          />
        </Col>
        <Col xs={6} lg={3}>
          <StatTile
            label="Complete"
            value={schedule.pct_complete_actual === null || schedule.pct_complete_actual === undefined
              ? '—' : `${Number(schedule.pct_complete_actual).toFixed(0)}%`}
            sub={schedule.forecast_finish ? `Finish ${schedule.forecast_finish}` : 'No forecast finish'}
            icon="solar:check-square-broken"
            variant="info"
          />
        </Col>
      </Row>
    </WidgetBoundary>
  )
}

/** Budget/cash and forecast both return `{kpis: {section: {...}}}`; one renderer serves both. */
const SectionCard = ({ title, icon, path, projectCode, refreshSeconds, sections, empty }) => {
  const { data, status, error, refetch } = useCockpit(path, projectCode, refreshSeconds)
  const kpis = data?.kpis || {}

  const rows = useMemo(() => {
    const out = []
    sections.forEach(({ key, label, format }) => {
      const section = kpis[key] || {}
      Object.entries(section).forEach(([name, value]) => {
        if (value === null || value === undefined) return
        if (typeof value === 'object') return  // nested lists have their own homes
        out.push({ group: label, name, value: format ? format(value) : String(value) })
      })
    })
    return out
  }, [kpis, sections])

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon={icon} className="text-primary fs-20" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>{title}</span>
          {/* Only when something was actually measured. The engine returns
              `health: "green"` for a project it has no data for at all -- a
              default, not a finding -- and a green badge beside "no values"
              tells the reader the project is fine when nothing has been
              assessed. Suppressing it here rather than patching the engine
              keeps the blast radius to this card; the engine's own default is
              noted as a limitation. */}
          {data?.health && rows.length > 0 && (
            <Badge bg={`${HEALTH_VARIANT[data.health] || 'secondary'}-subtle`}
                   text={`${HEALTH_VARIANT[data.health] || 'secondary'}-emphasis`}>
              {data.health}
            </Badge>
          )}
          {data?.health && !rows.length && (
            <Badge bg="secondary-subtle" text="secondary-emphasis">not assessed</Badge>
          )}
        </div>
        <WidgetBoundary
          bare
          minHeight={160}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !rows.length}
          emptyMessage={empty}
          emptyHint="The planning engine returned no values for this project.">
          <div className="d-flex flex-column gap-1">
            {rows.map((row) => (
              <div key={`${row.group}-${row.name}`}
                   className="d-flex justify-content-between align-items-center">
                <span className="text-body-secondary text-truncate" style={{ fontSize: '0.76rem' }}>
                  {row.name.replace(/_/g, ' ')}
                </span>
                <span className="fw-semibold font-monospace ms-2" style={{ fontSize: '0.78rem' }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const RiskQuality = ({ widget, projectCode }) => {
  const { data, status, error, refetch } = useCockpit(
    '/api/project-management/dashboard/cockpit/risk-quality/', projectCode,
    widget?.refresh_seconds || 300,
  )

  const risk = data?.kpis?.risk || {}
  const topRisks = Array.isArray(risk.top_risks) ? risk.top_risks : []

  return (
    <Card className="h-100">
      <CardBody>
        <div className="d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:danger-triangle-broken" className="text-danger fs-20" />
          <span className="fw-semibold" style={{ fontSize: '0.9rem' }}>Risk & quality</span>
        </div>
        <WidgetBoundary
          bare
          minHeight={160}
          status={status}
          error={error}
          onRetry={refetch}
          isEmpty={status === 'ready' && !topRisks.length && risk.open_issues == null}
          emptyMessage="No risks or issues recorded"
          emptyHint="Risks and quality findings are captured in the planning module.">
          <>
            <Row className="g-2 mb-2">
              <Col xs={6}>
                <StatTile label="Open issues" value={risk.open_issues ?? '—'} compact
                          icon="solar:bug-broken" variant="danger" />
              </Col>
              <Col xs={6}>
                <StatTile label="Overdue responses" value={risk.overdue_responses ?? '—'} compact
                          icon="solar:clock-circle-broken" variant="warning" />
              </Col>
            </Row>
            {topRisks.length > 0 && (
              <RankedBarChart
                title=""
                data={topRisks.map((row) => ({
                  label: row.title || row.name || 'Risk',
                  value: Number(row.exposure || row.score || 0),
                }))}
                color="#ef4444"
                height={200}
                valueFormatter={(value) => Number(value).toFixed(1)}
                emptyText="No scored risks."
              />
            )}
          </>
        </WidgetBoundary>
      </CardBody>
    </Card>
  )
}

const ProjectsTab = ({ tab, filters }) => {
  const widgets = useMemo(
    () => Object.fromEntries((tab?.widgets || []).map((widget) => [widget.key, widget])),
    [tab],
  )

  const erp = useErpScope()
  const [projectCode, setProjectCode] = useState('')
  const [planned, setPlanned] = useState(null)

  const { filters: erpFilters, unmapped } = useMemo(
    () => erp.translate(filters), [erp, filters],
  )
  const erpCompany = erpFilters.company

  if (!erp.isReady) {
    return (
      <WidgetBoundary
        status={erp.status === 'ready' ? 'loading' : erp.status}
        error={erp.error}
        onRetry={erp.refetch}
        minHeight={220}
      />
    )
  }

  if (unmapped.includes('company')) {
    return (
      <Card className="border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:link-broken-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold text-warning-emphasis">
              This company is not known to the ERP service
            </div>
            {/* A sync gap, not a permission problem, and worth distinguishing:
                telling somebody they lack access to their own company sends them
                to the wrong person. */}
            <div className="text-body-secondary mt-1">
              It exists in HR but has no ERP counterpart yet, so project data cannot be
              resolved for it. This usually means the company snapshot has not synced.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  if (!erpCompany) {
    return (
      <Card className="border-warning-subtle bg-warning-subtle">
        <CardBody className="d-flex align-items-start gap-2">
          <IconifyIcon icon="solar:buildings-3-broken" className="text-warning-emphasis fs-20 flex-shrink-0" />
          <div style={{ fontSize: '0.8rem' }}>
            <div className="fw-semibold text-warning-emphasis">Choose a company to see projects</div>
            <div className="text-body-secondary mt-1">
              Projects, portfolios and their cockpits all belong to one company.
            </div>
          </div>
        </CardBody>
      </Card>
    )
  }

  return (
    <div>
      <div className="d-flex align-items-center gap-2 mb-3 flex-wrap">
        <ProjectPicker erpCompany={erpCompany} value={projectCode} onChange={setProjectCode} />
      </div>

      {/* Said once, at the top. Every tile below would otherwise show a dash and
          leave the reader to work out whether that means zero, broken, or not
          started. */}
      {planned === false && (
        <div className="d-flex gap-2 p-2 mb-3 rounded-3 border border-secondary-subtle bg-secondary-subtle"
             style={{ fontSize: '0.76rem', lineHeight: 1.5 }}>
          <IconifyIcon icon="solar:info-circle-broken" className="text-secondary fs-18 flex-shrink-0" />
          <div>
            <span className="fw-semibold">This project has no planning data yet. </span>
            The cockpit computes every figure from a planning profile, a schedule and
            budget links. Until those exist the engine has nothing to measure, so the
            values below are blank rather than zero.
          </div>
        </div>
      )}

      {widgets['projects.portfolio_health'] && (
        <div className="mb-3">
          <PortfolioHealth widget={widgets['projects.portfolio_health']} erpCompany={erpCompany} />
        </div>
      )}

      {widgets['projects.kpis'] && projectCode && (
        <div className="mb-3">
          <KpiCards widget={widgets['projects.kpis']} projectCode={projectCode} onCoverage={setPlanned} />
        </div>
      )}

      <Row className="g-3 mb-3">
        {widgets['projects.financial'] && projectCode && (
          <Col lg={6}>
            <SectionCard
              title="Budget & cash"
              icon="solar:banknote-2-broken"
              path="/api/project-management/dashboard/cockpit/financial/"
              projectCode={projectCode}
              refreshSeconds={widgets['projects.financial'].refresh_seconds || 600}
              sections={[
                { key: 'cost', label: 'Cost', format: (v) => money(v) },
                { key: 'cash', label: 'Cash', format: (v) => money(v) },
              ]}
              empty="No budget or cash figures"
            />
          </Col>
        )}
        {widgets['projects.risk_quality'] && projectCode && (
          <Col lg={6}>
            <RiskQuality widget={widgets['projects.risk_quality']} projectCode={projectCode} />
          </Col>
        )}
      </Row>

      <Row className="g-3">
        {widgets['projects.forecast'] && projectCode && (
          <Col lg={6}>
            <SectionCard
              title="Forecast"
              icon="solar:graph-new-broken"
              path="/api/project-management/dashboard/cockpit/forecast/"
              projectCode={projectCode}
              refreshSeconds={widgets['projects.forecast'].refresh_seconds || 600}
              sections={[
                { key: 'schedule', label: 'Schedule' },
                { key: 'cost', label: 'Cost' },
              ]}
              empty="No forecast available"
            />
          </Col>
        )}
        {widgets['projects.resource_load'] && projectCode && (
          <Col lg={6}>
            <SectionCard
              title="Resource load"
              icon="solar:users-group-rounded-broken"
              path="/api/project-management/dashboard/cockpit/resource-load/"
              projectCode={projectCode}
              refreshSeconds={widgets['projects.resource_load'].refresh_seconds || 600}
              sections={[{ key: 'resource', label: 'Resource' }]}
              empty="No resource figures"
            />
          </Col>
        )}
      </Row>
    </div>
  )
}

export default ProjectsTab
