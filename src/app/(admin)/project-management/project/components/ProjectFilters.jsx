import React from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import FilterContainer from '@/components/FilterContainer';

const ProjectFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    locationOptions = [],
    location = '',
    onLocationChange,
    projectTypeOptions = [],
    projectType = '',
    onProjectTypeChange,
    managerOptions = [],
    manager = '',
    onManagerChange,
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProject,
    onOpenHistory,
    utilsLoading = false,
    managersLoading = false,
}) => {
    return (
        <FilterContainer activeFilterCount={activeFilterCount}>
            <Row className="align-items-end g-2">
                <Col xs={12} md={3}>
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

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Location"
                        options={locationOptions}
                        value={location}
                        onChange={(e) => onLocationChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading...' : 'All locations'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Project Type"
                        options={projectTypeOptions}
                        value={projectType}
                        onChange={(e) => onProjectTypeChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading...' : 'All types'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Manager"
                        options={managerOptions}
                        value={manager}
                        onChange={(e) => onManagerChange(e.target.value)}
                        placeholder={!location ? 'Select location first' : managersLoading ? 'Loading...' : 'All managers'}
                        showIcon={false}
                        disabled={!location || managersLoading}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                        onClick={onResetFilters}
                        disabled={activeFilterCount === 0}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
                    </AppButton>

                    {canCreate && (
                        <AppButton
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onCreateProject}
                            disabled={!company}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Project
                        </AppButton>
                    )}

                    {canAuditViewModel && (
                        <AppButton
                            variant="secondary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onOpenHistory}
                        >
                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
                        </AppButton>
                    )}
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default ProjectFilters;
