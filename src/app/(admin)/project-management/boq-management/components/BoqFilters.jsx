import React from 'react';
import { Button, Col, Row } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import FilterContainer from '@/components/FilterContainer';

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
        <FilterContainer activeFilterCount={activeFilterCount}>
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

            <Row className="mt-2">
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    <Button
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                        onClick={onResetFilters}
                        disabled={activeFilterCount === 0}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
                    </Button>

                    {canCreate && (
                        <Button
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onCreateBoqHeader}
                            disabled={!company}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create BOQ Header
                        </Button>
                    )}

                    {canAuditViewModel && (
                        <Button
                            variant="secondary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onOpenHistory}
                        >
                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
                        </Button>
                    )}
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BoqFilters;
