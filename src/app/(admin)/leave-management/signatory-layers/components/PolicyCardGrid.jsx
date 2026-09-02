'use client';

import React, { useMemo } from 'react';
import { Row, Col, Card, CardBody, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import InfoAlert from '@/components/ui/InfoAlert';

/**
 * PolicyCardGrid
 * Step 3: Displays leave policy cards for the selected company/location with a single Leave Policy filter.
 */
const PolicyCardGrid = ({
    policies = [],
    selectedPolicyId = '',
    onSelectPolicy,
    companyName = '',
    locationName = '',
    loading = false,
}) => {
    // Format options for the dropdown
    const policyDropdownOptions = useMemo(() => {
        return policies.map((p) => ({
            value: String(p.id),
            label: p.leave_type || p.name || `Policy #${p.id}`,
        }));
    }, [policies]);

    return (
        <div className="signatory-policy-grid-view">
            {/* Context Info Guide */}
            <InfoAlert variant="light" className="border shadow-none mb-3.5" icon="solar:info-circle-broken">
                Select a <strong>Leave Policy</strong> configured for <strong>{locationName || 'the selected location'}</strong> to view and manage its approval signatory layers.
            </InfoAlert>

            {/* Filter Toolbar */}
            <Card className="border shadow-sm mb-4">
                <CardBody className="p-3.5">
                    <Row className="g-3 align-items-end justify-content-between">
                        {/* Leave Policy Filter Dropdown */}
                        <Col xs={12} md={6} lg={5}>
                            <UniversalSearchableDropdown
                                label="Filter by Leave Policy"
                                options={policyDropdownOptions}
                                value={selectedPolicyId}
                                onChange={(e) => {
                                    if (e.target.value) {
                                        onSelectPolicy(e.target.value);
                                    }
                                }}
                                placeholder="Select a leave policy..."
                                clearable={false}
                                showIcon={true}
                                icon="solar:document-text-broken"
                            />
                        </Col>

                        {/* Summary Counter */}
                        <Col xs={12} md={4} lg={3} className="text-md-end">
                            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-primary bg-opacity-10 border border-primary border-opacity-25 text-primary">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-15 align-middle" />
                                <span className="fs-12 fw-semibold">
                                    {policies.length} {policies.length === 1 ? 'Policy' : 'Policies'}
                                </span>
                            </div>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Loading State */}
            {loading ? (
                <div className="text-center py-5 my-4">
                    <Spinner animation="border" variant="primary" />
                    <p className="mt-3 text-muted fs-13 fw-medium">Loading leave policies...</p>
                </div>
            ) : policies.length === 0 ? (
                /* Empty State */
                <Card className="border border-dashed text-center py-5 shadow-sm my-3">
                    <CardBody className="py-5">
                        <div className="avatar-xl bg-light rounded-circle mx-auto mb-3.5 d-flex align-items-center justify-content-center">
                            <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-muted" />
                        </div>
                        <h5 className="fw-semibold text-dark mb-1">No Leave Policies Found</h5>
                        <p className="text-muted fs-13 mb-0 mx-auto" style={{ maxWidth: '420px' }}>
                            No leave policies are registered for {companyName || 'this company'}.
                        </p>
                    </CardBody>
                </Card>
            ) : (
                /* Policy Cards Grid with generous row & column gaps */
                <Row className="row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 gx-3.5 gy-4">
                    {policies.map((policy) => {
                        const policyId = String(policy.id);
                        const isSelected = String(selectedPolicyId) === policyId;
                        const leaveType = policy.leave_type || policy.name || `Policy #${policy.id}`;

                        return (
                            <Col key={policy.id}>
                                <Card
                                    onClick={() => onSelectPolicy(policyId)}
                                    className={`h-100 border transition-all cursor-pointer signatory-entity-card ${
                                        isSelected
                                            ? 'border-primary shadow-sm bg-primary-subtle'
                                            : 'border-light-subtle shadow-sm hover-border-primary'
                                    }`}
                                    style={{
                                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.25s ease',
                                    }}
                                >
                                    <CardBody className="p-3.5 d-flex flex-column justify-content-between">
                                        <div>
                                            {/* Top Header: Icon + Code Badge */}
                                            <div className="d-flex align-items-start justify-content-between gap-2.5 mb-3">
                                                <div
                                                    className="avatar-md rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center fs-18 border border-primary border-opacity-25 shadow-sm"
                                                    style={{ width: '44px', height: '44px' }}
                                                >
                                                    <IconifyIcon icon="solar:calendar-date-broken" />
                                                </div>

                                                <Badge
                                                    bg="light"
                                                    text="dark"
                                                    className="border font-monospace fs-11 px-2.5 py-1.5 rounded-2"
                                                >
                                                    ID #{policy.id}
                                                </Badge>
                                            </div>

                                            {/* Policy / Leave Type Name */}
                                            <h6 className="fw-bold text-dark mb-1 fs-15 text-truncate-2" title={leaveType}>
                                                {leaveType}
                                            </h6>

                                            {/* Description (if present) */}
                                            {policy.description && (
                                                <div className="text-muted fs-12 mt-1">
                                                    <span className="text-truncate d-block">
                                                        {policy.description}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom Action Footer */}
                                        <div className="pt-3 mt-3 border-top d-flex align-items-center justify-content-between text-primary fs-13 fw-semibold">
                                            <span>View Signatory Layers</span>
                                            <div className="avatar-xs rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center transition-all action-arrow-badge">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="fs-14 text-primary" />
                                            </div>
                                        </div>
                                    </CardBody>
                                </Card>
                            </Col>
                        );
                    })}
                </Row>
            )}

            <style jsx global>{`
                .signatory-entity-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.4) !important;
                }
                .signatory-entity-card:hover .action-arrow-badge {
                    background-color: rgba(var(--bs-primary-rgb), 0.22) !important;
                    transform: translateX(4px);
                }
            `}</style>
        </div>
    );
};

export default PolicyCardGrid;
