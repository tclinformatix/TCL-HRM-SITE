'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { guideAnchor } from '@/guidance/anchor';

const CompanyDepartmentTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) => k !== 'search' && k !== 'company' && k !== 'company_id' && v !== '' && v !== null && v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        return list;
    }, []);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company-department-type.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="company-department-type.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Department Type"
                        createDisabled={utilsLoading || !company}
                        showReset={false}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default CompanyDepartmentTypeFilters;
