'use client';

import React, { useState, useMemo } from 'react';
import { Row, Col, Card, CardBody, Form, InputGroup, Badge, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';

/**
 * PolicyCardGrid
 * Step 3: Displays leave policy cards for the selected company/location with a single Leave Policy filter and fast instant search.
 */
const PolicyCardGrid = ({
    policies = [],
    selectedPolicyId = '',
    onSelectPolicy,
    companyName = '',
    locationName = '',
    loading = false,
}) => {
    const [searchTerm, setSearchTerm] = useState('');

    // Filter policies locally based on search input
    const filteredPolicies = useMemo(() => {
        if (!searchTerm.trim()) return policies;
        const term = searchTerm.toLowerCase();
        return policies.filter((p) => {
            const leaveType = (p.leave_type || p.name || p.title || '').toLowerCase();
            const code = (p.code || p.policy_code || '').toLowerCase();
            const id = String(p.id || '');
            return leaveType.includes(term) || code.includes(term) || id.includes(term);
        });
    }, [policies, searchTerm]);

    // Format options for the dropdown
    const policyDropdownOptions = useMemo(() => {
        return policies.map((p) => ({
            value: String(p.id),
            label: p.leave_type || p.name || `Policy #${p.id}`,
        }));
    }, [policies]);

    return (
        <div className="signatory-policy-grid-view">
            {/* Filter and Search Bar */}
            <Card className="border shadow-sm mb-4">
                <CardBody className="p-3.5">
                    <Row className="g-3 align-items-end">
                        {/* Leave Policy Filter Dropdown */}
                        <Col xs={12} md={5} lg={4}>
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

                        {/* Search Input */}
                        <Col xs={12} md={5} lg={5}>
                            <Form.Group className="mb-0">
                                <Form.Label className="fs-12 fw-medium text-muted mb-1.5 d-flex align-items-center gap-1">
                                    <IconifyIcon icon="solar:magnifer-broken" className="text-success fs-14" />
                                    <span>Search Policy Cards</span>
                                </Form.Label>
                                <InputGroup>
                                    <InputGroup.Text className="bg-light-subtle border-end-0 text-muted ps-3">
                                        <IconifyIcon icon="solar:magnifer-broken" className="fs-16" />
                                    </InputGroup.Text>
                                    <Form.Control
                                        type="text"
                                        placeholder="Search by policy name or leave type..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="border-start-0 ps-1"
                                    />
                                    {searchTerm && (
                                        <InputGroup.Text
                                            className="bg-light-subtle cursor-pointer pe-3 text-muted hover-text-dark"
                                            onClick={() => setSearchTerm('')}
                                            title="Clear search"
                                        >
                                            <IconifyIcon icon="solar:close-circle-bold" className="fs-15" />
                                        </InputGroup.Text>
                                    )}
                                </InputGroup>
                            </Form.Group>
                        </Col>

                        {/* Summary Counter */}
                        <Col xs={12} md={2} lg={3} className="text-md-end">
                            <div className="d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill bg-success bg-opacity-10 border border-success border-opacity-25 text-success">
                                <IconifyIcon icon="solar:document-text-broken" className="fs-15 align-middle" />
                                <span className="fs-12 fw-semibold">
                                    {filteredPolicies.length} {filteredPolicies.length === 1 ? 'Policy' : 'Policies'}
                                </span>
                            </div>
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* Loading State */}
            {loading ? (
                <div className="text-center py-5 my-4">
                    <Spinner animation="border" variant="success" />
                    <p className="mt-3 text-muted fs-13 fw-medium">Loading leave policies...</p>
                </div>
            ) : filteredPolicies.length === 0 ? (
                /* Empty State */
                <Card className="border border-dashed text-center py-5 shadow-sm my-3">
                    <CardBody className="py-5">
                        <div className="avatar-xl bg-light rounded-circle mx-auto mb-3.5 d-flex align-items-center justify-content-center">
                            <IconifyIcon icon="solar:document-text-broken" className="fs-40 text-muted" />
                        </div>
                        <h5 className="fw-semibold text-dark mb-1">No Leave Policies Found</h5>
                        <p className="text-muted fs-13 mb-4 mx-auto" style={{ maxWidth: '420px' }}>
                            {searchTerm
                                ? `No leave policies matched "${searchTerm}". Try adjusting your search query.`
                                : `No leave policies are registered for ${companyName || 'this company'}.`}
                        </p>
                        {searchTerm && (
                            <AppButton
                                variant="outline-success"
                                size="sm"
                                onClick={() => setSearchTerm('')}
                                icon="solar:restart-broken"
                                className="px-3 py-1.5 rounded-pill"
                            >
                                Reset Search
                            </AppButton>
                        )}
                    </CardBody>
                </Card>
            ) : (
                /* Policy Cards Grid */
                <Row className="row-cols-1 row-cols-sm-2 row-cols-lg-3 row-cols-xl-4 g-3.5">
                    {filteredPolicies.map((policy) => {
                        const policyId = String(policy.id);
                        const isSelected = String(selectedPolicyId) === policyId;
                        const leaveType = policy.leave_type || policy.name || `Policy #${policy.id}`;

                        return (
                            <Col key={policy.id}>
                                <Card
                                    onClick={() => onSelectPolicy(policyId)}
                                    className={`h-100 border transition-all cursor-pointer signatory-entity-card ${
                                        isSelected
                                            ? 'border-success shadow-sm bg-success-subtle'
                                            : 'border-light-subtle shadow-sm hover-border-success'
                                    }`}
                                    style={{
                                        transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.25s ease',
                                    }}
                                >
                                    <CardBody className="p-4 d-flex flex-column justify-content-between">
                                        <div>
                                            {/* Top Header: Icon + Code Badge */}
                                            <div className="d-flex align-items-start justify-content-between gap-2.5 mb-3.5">
                                                <div
                                                    className="avatar-md rounded-3 bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center fs-20 border border-success border-opacity-25 shadow-sm"
                                                    style={{ width: '48px', height: '48px' }}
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
                                            <h6 className="fw-bold text-dark mb-2 fs-15 text-truncate-2" title={leaveType}>
                                                {leaveType}
                                            </h6>

                                            {/* Subtitle / Meta */}
                                            <div className="text-muted fs-12 mb-3.5">
                                                {policy.description ? (
                                                    <span className="text-truncate d-block">
                                                        {policy.description}
                                                    </span>
                                                ) : (
                                                    <span className="text-muted fst-italic">
                                                        Click to view and configure signatory layers
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Bottom Action Footer */}
                                        <div className="pt-3 border-top d-flex align-items-center justify-content-between text-success fs-13 fw-semibold">
                                            <span>View Signatory Layers</span>
                                            <div className="avatar-xs rounded-circle bg-success bg-opacity-10 d-flex align-items-center justify-content-center transition-all action-arrow-badge">
                                                <IconifyIcon icon="solar:arrow-right-broken" className="fs-14 text-success" />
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
                .signatory-entity-card {
                    min-height: 220px;
                }
                .signatory-entity-card:hover {
                    transform: translateY(-5px);
                    box-shadow: 0 12px 26px rgba(0, 0, 0, 0.1) !important;
                }
                .signatory-entity-card:hover .action-arrow-badge {
                    background-color: var(--bs-success) !important;
                    transform: translateX(4px);
                }
                .signatory-entity-card:hover .action-arrow-badge svg,
                .signatory-entity-card:hover .action-arrow-badge [data-icon] {
                    color: #ffffff !important;
                }
            `}</style>
        </div>
    );
};

export default PolicyCardGrid;
