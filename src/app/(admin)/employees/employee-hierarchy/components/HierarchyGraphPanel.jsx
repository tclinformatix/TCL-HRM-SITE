'use client'

import { Alert, Badge, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import {
  AppButton,
  IconifyIcon,
  UniversalSearchableDropdown,
  guideAnchor,
} from '@/core'
import OrgChart from '@/components/orgchart/OrgChart'

const DIRECTION_OPTIONS = [
  { value: 'both', label: 'Managers and reports' },
  { value: 'up', label: 'Managers only' },
  { value: 'down', label: 'Reports only' },
]

const DEPTH_OPTIONS = [
  { value: '__all__', label: 'All' },
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
]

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
              <div style={{ minWidth: 195 }}>
                <UniversalSearchableDropdown
                  size="sm"
                  options={DIRECTION_OPTIONS}
                  value={direction}
                  onValueChange={(val) => onDirectionChange(val || 'both')}
                  showIcon={false}
                  isClearable={false}
                  placeholder="Graph direction"
                  aria-label="Graph direction"
                />
              </div>
            </Col>
            <Col>
              <Form.Label className="fs-12 text-secondary mb-1">Levels</Form.Label>
              <div style={{ minWidth: 96 }}>
                <UniversalSearchableDropdown
                  size="sm"
                  options={DEPTH_OPTIONS}
                  value={depth || '__all__'}
                  onValueChange={(val) => onDepthChange(val === '__all__' ? '' : (val || ''))}
                  showIcon={false}
                  isClearable={false}
                  placeholder="All"
                  aria-label="Levels"
                />
              </div>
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
