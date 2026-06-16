import React from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown';
import FilterContainer from '@/components/FilterContainer';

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
        <FilterContainer activeFilterCount={activeFilterCount}>
            <Row className="align-items-stretch g-2">
                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Company" required
                        options={companyOptions} value={company}
                        onChange={e => onCompanyChange(e.target.value)}
                        placeholder="Select company…" showIcon={false}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Project" options={projectOptions} value={project}
                        onChange={e => onProjectChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                        showIcon={false} disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="BOQ Header" options={boqHeaderOptions} value={boqHeader}
                        onChange={e => onBoqHeaderChange(e.target.value)}
                        placeholder="All BOQ headers"
                        showIcon={false} disabled={!project}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Work Breakdown" options={workBreakdownOptions} value={workBreakdown}
                        onChange={e => onWorkBreakdownChange(e.target.value)}
                        placeholder="All work breakdowns"
                        showIcon={false} disabled={!company}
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
                            onClick={onCreateClick}
                            disabled={!company || utilsLoading}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add BOQ Item
                        </AppButton>
                    )}

                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                        onClick={onClearFilters}
                        disabled={activeFilterCount === 0}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
                    </AppButton>

                    {canAuditViewModel && (
                        <AppButton
                            variant="secondary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onHistoryClick}
                        >
                            <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" /> History
                        </AppButton>
                    )}
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BoqItemFilters;
