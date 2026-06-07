'use client';

import React from 'react';
import { Button, Card, CardBody, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';

const BoqFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    projectOptions = [],
    project = '',
    onProjectChange,
    statusOptions = [],
    status = '',
    onStatusChange,
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateBoqHeader,
    onOpenHistory,
    utilsLoading = false,
}) => {
    return (
        <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
            <CardBody className="py-2">
                <Row className="align-items-end g-2">
                    <Col xs={12} md={4}>
                        <UniversalSearchableDropdown
                            label="Company"
                            required
                            options={companyOptions}
                            value={company}
                            onChange={(e) => onCompanyChange(e.target.value)}
                            placeholder="Select company..."
                            showIcon={false}
                        />
                    </Col>

                    <Col xs={12} md={4}>
                        <UniversalSearchableDropdown
                            label="Project"
                            options={projectOptions}
                            value={project}
                            onChange={(e) => onProjectChange(e.target.value)}
                            placeholder={utilsLoading ? 'Loading...' : 'All projects'}
                            showIcon={false}
                            disabled={!company || utilsLoading}
                        />
                    </Col>

                    <Col xs={12} md={4}>
                        <UniversalSearchableDropdown
                            label="Status"
                            options={statusOptions}
                            value={status}
                            onChange={(e) => onStatusChange(e.target.value)}
                            placeholder="All statuses"
                            showIcon={false}
                            disabled={!company}
                        />
                    </Col>
                </Row>

                <Row className="mt-2 g-2">
                    <Col xs={12} className="d-flex flex-wrap justify-content-start justify-content-lg-end gap-2 pb-1">
                        <Button variant="light" size="sm" className="text-nowrap" onClick={onResetFilters} disabled={activeFilterCount === 0}>
                            <IconifyIcon icon="solar:restart-broken" className="me-1" /> Reset
                        </Button>

                        {canCreate && (
                            <Button variant="primary" size="sm" className="text-nowrap" onClick={onCreateBoqHeader} disabled={!company}>
                                <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create BOQ Header
                            </Button>
                        )}

                        {canAuditViewModel && (
                            <Button variant="secondary" size="sm" className="text-nowrap" onClick={onOpenHistory}>
                                <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                            </Button>
                        )}
                    </Col>
                </Row>
            </CardBody>
        </Card>
    );
};

export default BoqFilters;
