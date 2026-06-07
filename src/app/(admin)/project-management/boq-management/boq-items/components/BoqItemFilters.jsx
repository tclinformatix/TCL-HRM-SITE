'use client';

import React from 'react';
import { Button, Card, CardBody, CardHeader, Col, Row, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const BoqItemFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    projectOptions = [],
    project = '',
    onProjectChange,
    boqHeaderOptions = [],
    boqHeader = '',
    onBoqHeaderChange,
    workBreakdownOptions = [],
    workBreakdown = '',
    onWorkBreakdownChange,
    onClearFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onHistoryClick,
    utilsLoading = false,
}) => {
    return (
        <div className="animate__animated animate__fadeIn">
            {/* ── Company Card ────────────────────────── */}
            <Card className="mb-3 border-0 shadow-sm">
                <CardBody className="py-2">
                    <Row className="align-items-end g-2">
                        <Col xs={12} sm={6} md={4}>
                            <UniversalSearchableDropdown
                                label="Company" required
                                options={companyOptions} value={company}
                                onChange={e => onCompanyChange(e.target.value)}
                                placeholder="Select company…" showIcon={false}
                            />
                        </Col>
                        <Col className="d-flex justify-content-end gap-2 pb-1">
                            {canCreate && (
                                <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateClick} disabled={!company || utilsLoading}>
                                    <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Add BOQ Item
                                </Button>
                            )}
                            {canAuditViewModel && (
                                <Button variant="secondary" size="sm" className="text-nowrap" onClick={onHistoryClick}>
                                    <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                                </Button>
                            )}
                        </Col>
                    </Row>
                </CardBody>
            </Card>

            {/* ── Filters Card ─────────────────────────── */}
            <Card className="mb-3 border-0 shadow-sm">
                <CardHeader className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
                    <span className="fw-semibold d-flex align-items-center gap-2 text-dark">
                        <IconifyIcon icon="solar:filter-broken" className="fs-16 text-primary" /> Filters
                        {activeFilterCount > 0 && <Badge bg="primary" pill className="fw-normal">{activeFilterCount}</Badge>}
                    </span>
                    {activeFilterCount > 0 && (
                        <Button variant="outline-secondary" size="sm" onClick={onClearFilters}>
                            <IconifyIcon icon="solar:close-circle-broken" className="me-1" /> Clear Filters
                        </Button>
                    )}
                </CardHeader>
                <CardBody className="py-3">
                    <Row className="g-2">
                        <Col xs={12} sm={6} md={4}>
                            <UniversalSearchableDropdown
                                label="Project" options={projectOptions} value={project}
                                onChange={e => onProjectChange(e.target.value)}
                                placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                                showIcon={false} disabled={!company || utilsLoading}
                            />
                        </Col>

                        <Col xs={12} sm={6} md={4}>
                            <UniversalSearchableDropdown
                                label="BOQ Header" options={boqHeaderOptions} value={boqHeader}
                                onChange={e => onBoqHeaderChange(e.target.value)}
                                placeholder="All BOQ headers"
                                showIcon={false} disabled={!project}
                            />
                        </Col>

                        <Col xs={12} sm={6} md={4}>
                            <UniversalSearchableDropdown
                                label="Work Breakdown" options={workBreakdownOptions} value={workBreakdown}
                                onChange={e => onWorkBreakdownChange(e.target.value)}
                                placeholder="All work breakdowns"
                                showIcon={false} disabled={!company}
                            />
                        </Col>
                    </Row>
                </CardBody>
            </Card>
        </div>
    );
};

export default BoqItemFilters;
