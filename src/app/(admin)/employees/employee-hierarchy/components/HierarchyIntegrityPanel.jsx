'use client'

import { Accordion, Badge, Card, CardBody, CardHeader, CardTitle, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HierarchyIntegritySection from './HierarchyIntegritySection'

/**
 * Problems in the reporting structure that a person has to resolve.
 *
 * Every section is paged server-side: these lists scale with headcount rather
 * than with the size of the problem, so a company that has never set up
 * reporting lines produces one row per employee. The badge on each section shows
 * the FULL count, not the page.
 *
 * Duplicates, self-reporting rows and cycles are shown even though the database
 * constraints now prevent them: a database migrated from before those
 * constraints should be able to demonstrate that it is clean, and "0 found" is
 * an answer worth being able to give.
 */

const SECTIONS = [
  {
    key: 'employees_without_reporting_line',
    title: 'Employees with no reporting line',
    hint: 'Their leave and loan requests have no line-manager approver.',
    variant: 'warning',
    columns: [
      { key: 'employee_id', label: 'Employee ID', mono: true },
      { key: 'employee_name', label: 'Name' },
      { key: 'department', label: 'Department' },
      { key: 'designation', label: 'Designation' },
    ],
  },
  {
    key: 'lines_managed_by_inactive_employees',
    title: 'Lines managed by an inactive employee',
    hint: 'Approvals routed here will never be actioned. Reassign the manager.',
    variant: 'danger',
    columns: [
      { key: 'employee_id', label: 'Employee', mono: true },
      { key: 'employee_name', label: 'Name' },
      { key: 'manager_id', label: 'Manager', mono: true },
      { key: 'manager_name', label: 'Manager Name' },
      { key: 'manager_status', label: 'Manager Status' },
    ],
    action: { label: 'Reassign', icon: 'solar:transfer-horizontal-broken', field: 'manager_id' },
  },
  {
    key: 'managers_without_reporting_lines',
    title: 'Managers with no reporting line of their own',
    hint: 'The chain stops here, so nothing escalates above this manager.',
    variant: 'info',
    columns: [
      { key: 'employee_id', label: 'Employee', mono: true },
      { key: 'employee_name', label: 'Name' },
      { key: 'manager_id', label: 'Manager', mono: true },
      { key: 'manager_name', label: 'Manager Name' },
    ],
  },
  {
    key: 'duplicate_active_levels',
    title: 'Duplicate active levels',
    hint: 'Prevented by a database constraint since the hierarchy migration.',
    variant: 'danger',
    columns: [
      { key: 'employee_id', label: 'Employee', mono: true },
      { key: 'hierarchy_level', label: 'Level' },
      { key: 'count', label: 'Rows' },
    ],
  },
  {
    key: 'self_reporting',
    title: 'Employees recorded as their own manager',
    hint: 'Prevented by a database constraint since the hierarchy migration.',
    variant: 'danger',
    columns: [{ key: 'employee_id', label: 'Employee', mono: true }],
  },
]

const HierarchyIntegrityPanel = ({
  integrity,
  loading,
  sectionLoading = null,
  onRefresh,
  onFixManager,
  canUpdate,
  pages = {},
  onSectionPageChange,
  issuePageSize,
  onIssuePageSizeChange,
}) => {
  if (loading) {
    return (
      <Card>
        <CardBody className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 mb-0 text-secondary">Checking the reporting structure...</p>
        </CardBody>
      </Card>
    )
  }

  if (!integrity) {
    return (
      <Card>
        <CardBody className="text-center py-5 text-secondary">
          Select a company to run the integrity check.
        </CardBody>
      </Card>
    )
  }

  const issueCount = integrity.issue_count ?? 0
  const cycles = integrity.cycles || []

  return (
    <Card>
      <CardHeader className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <CardTitle as="h5" className="mb-0 d-flex align-items-center gap-2">
          <IconifyIcon
            icon={issueCount ? 'solar:shield-warning-broken' : 'solar:shield-check-broken'}
            className={issueCount ? 'text-warning' : 'text-success'}
          />
          Structure Integrity
          <Badge bg={issueCount ? 'warning' : 'success'} className="ms-1">
            {issueCount} {issueCount === 1 ? 'issue' : 'issues'}
          </Badge>
        </CardTitle>
        <AppButton variant="outline-secondary" icon="solar:refresh-broken" onClick={onRefresh}>
          Re-check
        </AppButton>
      </CardHeader>

      <CardBody>
        {issueCount === 0 ? (
          <div className="text-center py-4">
            <IconifyIcon icon="solar:shield-check-broken" className="fs-1 text-success" />
            <p className="mt-2 mb-0 text-secondary">
              No problems found. Every active employee has a reporting line, and every
              manager is active.
            </p>
          </div>
        ) : (
          <Accordion alwaysOpen defaultActiveKey={['0']}>
            {SECTIONS.map((section, index) => {
              const data = integrity[section.key]
              if (!data || !data.count) return null

              return (
                <Accordion.Item eventKey={String(index)} key={section.key}>
                  <Accordion.Header>
                    <span className="d-flex align-items-center gap-2">
                      <Badge bg={section.variant}>{data.count}</Badge>
                      {section.title}
                    </span>
                  </Accordion.Header>
                  <Accordion.Body>
                    <HierarchyIntegritySection
                      section={data}
                      columns={section.columns}
                      hint={section.hint}
                      loading={sectionLoading === section.key}
                      onPageChange={(page) => onSectionPageChange?.(section.key, page)}
                      pageSize={issuePageSize}
                      onPageSizeChange={onIssuePageSizeChange}
                      rowAction={
                        section.action && canUpdate
                          ? {
                            label: section.action.label,
                            icon: section.action.icon,
                            onClick: (row) => onFixManager?.(row[section.action.field]),
                          }
                          : null
                      }
                    />
                  </Accordion.Body>
                </Accordion.Item>
              )
            })}

            {cycles.length > 0 && (
              <Accordion.Item eventKey="cycles">
                <Accordion.Header>
                  <span className="d-flex align-items-center gap-2">
                    <Badge bg="danger">{cycles.length}</Badge>
                    Reporting loops
                  </span>
                </Accordion.Header>
                <Accordion.Body>
                  <p className="text-secondary fs-13">
                    A loop means an approval chain can never terminate. These should be
                    impossible to create through the application &mdash; if any appear here,
                    they predate the hierarchy constraints and need manual repair.
                  </p>
                  {cycles.map((cycle, index) => (
                    <div key={index} className="font-monospace fs-13">
                      {cycle.join(' → ')}
                    </div>
                  ))}
                </Accordion.Body>
              </Accordion.Item>
            )}
          </Accordion>
        )}
      </CardBody>
    </Card>
  )
}

export default HierarchyIntegrityPanel
