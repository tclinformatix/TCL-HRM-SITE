'use client';

import { useMemo, useState } from 'react';
import { Alert, Badge, Card, CardBody, CardHeader, CardTitle, Col, Row, Table } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import OrgChart from '@/components/orgchart/OrgChart';
import {
    AppButton,
    IconifyIcon,
    UniversalSearchableDropdown,
    useFeaturePermissions,
} from '@/core';
import { useHierarchyGraph } from '@/app/(admin)/employees/employee-hierarchy/hooks/useHierarchyGraph';

const DIRECTION_OPTIONS = [
    { value: 'both', label: 'Managers and reports' },
    { value: 'up', label: 'Managers only' },
    { value: 'down', label: 'Reports only' },
];

/**
 * "Who manages this employee, and who do they manage."
 *
 * Renders the same `OrgChart` as the hierarchy page, focused on this employee.
 * The manager list below it is the part that matters operationally: an employee
 * with several managers has several leave approvers, in level order, and this is
 * where that is visible from the employee's own record.
 */
const ReportingTab = ({ employee }) => {
    const router = useRouter();
    const [direction, setDirection] = useState('both');

    const { loading: permissionsLoading, can } = useFeaturePermissions('employee-hierarchy', [
        'view', 'update',
    ]);

    const employeeId = employee?.employee_id;
    const companyId = employee?.employee_company?.id
        || employee?.employee_company_id
        || employee?.employee_company;

    const { nodes, edges, stats, loading, error } = useHierarchyGraph({
        company: companyId,
        employeeId,
        direction,
        enabled: Boolean(companyId && employeeId) && !permissionsLoading && can.view,
    });

    // Managers are the negative-depth nodes; the ordering the approval chain
    // uses is nearest-first, which is what a signed depth already gives.
    const managers = useMemo(
        () => nodes
            .filter((node) => node.relation === 'manager')
            .sort((a, b) => b.depth - a.depth),
        [nodes]
    );

    const directReports = useMemo(
        () => nodes.filter((node) => node.relation === 'report' && node.depth === 1),
        [nodes]
    );

    if (permissionsLoading) return null;

    if (!can.view) {
        return (
            <Card>
                <CardBody className="text-center py-5 text-secondary">
                    <IconifyIcon icon="solar:lock-keyhole-broken" className="fs-1 d-block mb-2" />
                    You do not have permission to view reporting hierarchy.
                </CardBody>
            </Card>
        );
    }

    return (
        <div className="d-flex flex-column gap-3">
            <Card>
                <CardHeader className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <CardTitle as="h5" className="mb-0 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:users-group-rounded-broken" className="text-secondary" />
                        Reporting Structure
                        {stats && (
                            <Badge bg="secondary-subtle" text="body" className="border fw-normal">
                                {stats.node_count} people
                            </Badge>
                        )}
                    </CardTitle>

                    <div className="d-flex align-items-center gap-2">
                        <div style={{ width: 205 }}>
                            <UniversalSearchableDropdown
                                options={DIRECTION_OPTIONS}
                                value={direction}
                                onValueChange={(val) => setDirection(val || 'both')}
                                isClearable={false}
                                showIcon={false}
                                size="sm"
                                placeholder="Reporting graph direction"
                                aria-label="Reporting graph direction"
                            />
                        </div>

                        {can.update && (
                            <AppButton
                                variant="outline-primary"
                                icon="solar:pen-broken"
                                onClick={() => router.push(
                                    `/employees/employee-hierarchy?company_id=${companyId}&employee=${employeeId}`
                                )}
                            >
                                Manage
                            </AppButton>
                        )}
                    </div>
                </CardHeader>

                <CardBody>
                    {error ? (
                        <Alert variant="danger" className="mb-0 d-flex align-items-center gap-2">
                            <IconifyIcon icon="solar:danger-triangle-broken" />
                            {error}
                        </Alert>
                    ) : (
                        <OrgChart
                            nodes={nodes}
                            edges={edges}
                            loading={loading}
                            focusId={employeeId}
                            onOpenProfile={(id) => router.push(`/employees/${id}?tab=reporting`)}
                            height={480}
                            showMiniMap={false}
                            emptyText="No reporting lines have been set up for this employee yet."
                        />
                    )}
                </CardBody>
            </Card>

            <Row className="g-3">
                <Col lg={6}>
                    <Card className="h-100">
                        <CardHeader>
                            <CardTitle as="h5" className="mb-0 d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:arrow-up-broken" className="text-info" />
                                Reports To
                                <Badge bg="secondary-subtle" text="body" className="border fw-normal">
                                    {managers.length}
                                </Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardBody>
                            {managers.length === 0 ? (
                                <p className="text-secondary mb-0 fs-13">
                                    No manager assigned. Leave and loan requests from this employee
                                    will have no line-manager approver.
                                </p>
                            ) : (
                                <Table responsive size="sm" hover className="mb-0 align-middle">
                                    <tbody>
                                        {managers.map((manager) => (
                                            <tr key={manager.id}>
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-semibold fs-13">{manager.name}</span>
                                                        <small className="text-muted fs-12">
                                                            {manager.designation || '—'}
                                                            {manager.department ? ` · ${manager.department}` : ''}
                                                        </small>
                                                    </div>
                                                </td>
                                                <td className="text-end">
                                                    <small className="text-muted font-monospace fs-12">
                                                        {manager.id}
                                                    </small>
                                                </td>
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
                                <IconifyIcon icon="solar:arrow-down-broken" className="text-success" />
                                Direct Reports
                                <Badge bg="secondary-subtle" text="body" className="border fw-normal">
                                    {directReports.length}
                                </Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardBody>
                            {directReports.length === 0 ? (
                                <p className="text-secondary mb-0 fs-13">
                                    This employee does not manage anyone.
                                </p>
                            ) : (
                                <Table responsive size="sm" hover className="mb-0 align-middle">
                                    <tbody>
                                        {directReports.map((report) => (
                                            <tr key={report.id}>
                                                <td>
                                                    <div className="d-flex flex-column">
                                                        <span className="fw-semibold fs-13">{report.name}</span>
                                                        <small className="text-muted fs-12">
                                                            {report.designation || '—'}
                                                            {report.department ? ` · ${report.department}` : ''}
                                                        </small>
                                                    </div>
                                                </td>
                                                <td className="text-end">
                                                    {report.total_reports > 0 && (
                                                        <Badge bg="secondary-subtle" text="body" className="border fw-normal">
                                                            +{report.total_reports} below
                                                        </Badge>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            )}
                        </CardBody>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default ReportingTab;
