'use client'

import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import OrgChart from '@/components/orgchart/OrgChart'
import { guideAnchor } from '@/guidance/anchor'

/**
 * The org chart tab: a scope switcher above the shared `OrgChart`.
 *
 * "Scope" is only which parameters go to `/graph/` -- whole company, one
 * department, or one employee's ego graph. Clicking a node focuses it, which
 * switches the scope to that employee.
 */
const HierarchyGraphPanel = ({
  nodes,
  edges,
  stats,
  loading,
  error,
  focusEmployeeId,
  onFocusEmployee,
  onOpenProfile,
  onClearFocus,
  direction,
  onDirectionChange,
  depth,
  onDepthChange,
  includeInactive,
  onIncludeInactiveChange,
  departmentName,
  company,
  onRefresh,
}) => {
  if (!company) {
    return (
      <Card>
        <CardBody className="text-center py-5 text-secondary">
          Select a company to render its org chart.
        </CardBody>
      </Card>
    )
  }

  const scopeLabel = focusEmployeeId
    ? `Focused on ${focusEmployeeId}`
    : departmentName
      ? `${departmentName} department`
      : 'Whole company'

  return (
    <Card>
      <CardHeader className="d-flex flex-column gap-2">
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <IconifyIcon icon="solar:users-group-rounded-broken" className="text-secondary fs-18" />
            <span className="fw-semibold">{scopeLabel}</span>
            {stats && (
              <>
                <Badge bg="secondary-subtle" text="body" className="border">
                  {stats.node_count} people
                </Badge>
                <Badge bg="secondary-subtle" text="body" className="border">
                  {stats.edge_count} lines
                </Badge>
                {stats.max_depth > 0 && (
                  <Badge bg="secondary-subtle" text="body" className="border">
                    depth {stats.max_depth}
                  </Badge>
                )}
              </>
            )}
          </div>

          <div className="d-flex align-items-center gap-1">
            {focusEmployeeId && (
              <AppButton
                variant="outline-secondary"
                icon="solar:arrow-left-broken"
                onClick={onClearFocus}
                title="Back to the full chart"
              >
                Clear focus
              </AppButton>
            )}
            <AppButton variant="outline-secondary" icon="solar:refresh-broken" onClick={onRefresh} {...guideAnchor('employee-hierarchy.graph.refresh')}>
              Refresh
            </AppButton>
          </div>
        </div>

        {/* Direction and depth only mean anything for an ego graph. */}
        {focusEmployeeId && (
          <Row className="row-cols-auto g-2 align-items-end">
            <Col>
              <Form.Label className="fs-12 text-secondary mb-1">Show</Form.Label>
              <Form.Select
                size="sm"
                value={direction}
                onChange={(e) => onDirectionChange(e.target.value)}
                aria-label="Graph direction"
              >
                <option value="both">Managers and reports</option>
                <option value="up">Managers only</option>
                <option value="down">Reports only</option>
              </Form.Select>
            </Col>
            <Col>
              <Form.Label className="fs-12 text-secondary mb-1">Levels</Form.Label>
              <Form.Select
                size="sm"
                value={depth}
                onChange={(e) => onDepthChange(e.target.value)}
                aria-label="Graph depth"
              >
                <option value="">All</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
              </Form.Select>
            </Col>
            <Col className="d-flex align-items-center">
              <Form.Check
                type="switch"
                id="hierarchy-include-inactive"
                label="Include people who have left"
                className="fs-13"
                checked={includeInactive}
                onChange={(e) => onIncludeInactiveChange(e.target.checked)}
              />
            </Col>
          </Row>
        )}

        {!focusEmployeeId && (
          <Form.Check
            type="switch"
            id="hierarchy-include-inactive-scope"
            label="Include people who have left, and retired reporting lines"
            className="fs-13"
            checked={includeInactive}
            onChange={(e) => onIncludeInactiveChange(e.target.checked)}
          />
        )}
      </CardHeader>

      <CardBody>
        {error && (
          <Alert variant="danger" className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:danger-triangle-broken" />
            {error}
          </Alert>
        )}

        <OrgChart
          nodes={nodes}
          edges={edges}
          loading={loading}
          focusId={focusEmployeeId}
          onFocus={onFocusEmployee}
          onOpenProfile={onOpenProfile}
          height={620}
          emptyText={
            focusEmployeeId
              ? 'This employee has no reporting lines yet.'
              : 'No reporting lines have been set up for this scope yet.'
          }
        />
      </CardBody>
    </Card>
  )
}

export default HierarchyGraphPanel
