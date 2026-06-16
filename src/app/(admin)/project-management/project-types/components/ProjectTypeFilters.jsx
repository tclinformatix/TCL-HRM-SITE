import React from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import FilterContainer from '@/components/FilterContainer';

const ProjectTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProjectType,
    onOpenHistory,
    utilsLoading = false,
}) => {
    return (
        <FilterContainer activeFilterCount={0}>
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
            </Row>

            <Row className="mt-2">
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    {canCreate && (
                        <AppButton
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onCreateProjectType}
                            disabled={!company || utilsLoading}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create Project Type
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

export default ProjectTypeFilters;
