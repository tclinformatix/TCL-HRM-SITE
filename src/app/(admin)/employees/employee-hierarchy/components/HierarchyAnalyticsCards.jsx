'use client'

import { Card, CardBody, CardHeader, CardTitle, Col, Row, Spinner, Table } from 'react-bootstrap'
import KpiTile from '@/components/ui/KpiTile'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

/**
 * Headline reporting metrics for the selected company.
 *
 * Every figure here is company-scoped by the API. The endpoint this replaces
 * aggregated across every company in the database, so these numbers were
 * previously wrong for anyone operating more than one.
 */
const HierarchyAnalyticsCards = ({ analytics, loading }) => {
  if (loading) {
    return (
      <Card>
        <CardBody className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 mb-0 text-secondary">Loading analytics...</p>
        </CardBody>
      </Card>
    )
  }

  if (!analytics) {
    return (
      <Card>
        <CardBody className="text-center py-5 text-secondary">
          Select a company to see reporting analytics.
        </CardBody>
      </Card>
    )
  }

  const tiles = [
    {
      label: 'Reporting Lines',
      value: analytics.total_reporting_lines ?? 0,
      icon: 'solar:users-group-rounded-broken',
      variant: 'primary',
      sub: `${analytics.total_employees ?? 0} employees`,
    },
    {
      label: 'Managers',
      value: analytics.total_managers ?? 0,
      icon: 'solar:user-check-rounded-broken',
      variant: 'info',
      sub: `Avg span ${analytics.average_span_of_control ?? 0}`,
    },
    {
      label: 'Widest Span',
      value: analytics.max_span_of_control ?? 0,
      icon: 'solar:chart-square-broken',
      variant: 'success',
      sub: 'Most direct reports',
    },
    {
      label: 'Depth',
      value: analytics.max_hierarchy_level ?? 0,
      icon: 'solar:layers-minimalistic-broken',
      variant: 'purple',
      sub: 'Deepest reporting level',
    },
    {
      label: 'Primary Lines',
      value: analytics.primary_lines ?? 0,
      icon: 'solar:star-bold',
      variant: 'warning',
      sub: `${analytics.secondary_lines ?? 0} secondary`,
    },
    {
      label: 'Unassigned',
      value: analytics.employees_without_any_reporting_line ?? 0,
      icon: 'solar:danger-triangle-broken',
      variant: 'danger',
      sub: 'Active staff with no line',
    },
  ]

  const levels = Object.entries(analytics.hierarchy_levels || {})
    .map(([level, count]) => ({ level: Number(level), count }))
    .sort((a, b) => a.level - b.level)

  const topManagers = analytics.managers_with_most_subordinates || []

  return (
    <>
      <Row className="row-cols-2 row-cols-md-3 row-cols-xl-6 g-3 mb-4">
        {tiles.map((tile) => (
          <Col key={tile.label}>
            <KpiTile {...tile} />
          </Col>
        ))}
      </Row>

      <Row className="g-3">
        <Col lg={6}>
          <Card className="h-100">
            <CardHeader>
              <CardTitle as="h5" className="mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-secondary" />
                Reporting Levels
              </CardTitle>
            </CardHeader>
            <CardBody>
              {levels.length === 0 ? (
                <p className="text-secondary mb-0">No reporting lines yet.</p>
              ) : (
                <Table responsive size="sm" className="mb-0 align-middle">
                  <thead>
                    <tr>
                      <th>Level</th>
                      <th className="text-end">Reporting Lines</th>
                    </tr>
                  </thead>
                  <tbody>
                    {levels.map(({ level, count }) => (
                      <tr key={level}>
                        <td>
                          <span className="badge bg-body-tertiary text-body border font-monospace">{level}</span>
                          {level === 1 && <small className="text-muted ms-2">line manager of record</small>}
                        </td>
                        <td className="text-end fw-semibold">{count}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="h-100">
            <CardHeader>
              <CardTitle as="h5" className="mb-0 d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:user-check-rounded-broken" className="text-secondary" />
                Largest Teams
              </CardTitle>
            </CardHeader>
            <CardBody>
              {topManagers.length === 0 ? (
                <p className="text-secondary mb-0">No managers with direct reports yet.</p>
              ) : (
                <Table responsive size="sm" className="mb-0 align-middle">
                  <thead>
                    <tr>
                      <th>Manager</th>
                      <th className="text-end">Direct Reports</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topManagers.map((manager) => (
                      <tr key={manager.manager__employee_id}>
                        <td>
                          <div className="d-flex flex-column">
                            <span className="fw-semibold fs-13">
                              {[manager.manager__employee_first_name, manager.manager__employee_last_name]
                                .filter(Boolean).join(' ') || '—'}
                            </span>
                            <small className="text-muted font-monospace fs-12">
                              {manager.manager__employee_id}
                            </small>
                          </div>
                        </td>
                        <td className="text-end fw-semibold">{manager.subordinate_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default HierarchyAnalyticsCards
