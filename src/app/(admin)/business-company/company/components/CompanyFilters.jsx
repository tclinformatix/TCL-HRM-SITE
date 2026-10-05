'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const CompanyFilters = ({
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    companyTypeOptions = [],
    statusOptions = [],
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) => k !== 'search' && v !== '' && v !== null && v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        if (filters.company_type) {
            const match = companyTypeOptions.find((o) => String(o.value) === String(filters.company_type));
            list.push({
                key: 'company_type',
                label: 'Company Type',
                value: match?.label || filters.company_type,
            });
        }
        if (filters.status) {
            const match = statusOptions.find((o) => String(o.value) === String(filters.status));
            list.push({
                key: 'status',
                label: 'Status',
                value: match?.label || filters.status,
            });
        }
        return list;
    }, [filters, companyTypeOptions, statusOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Company Type Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company.filter.company_type')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Company Type"
                        options={companyTypeOptions}
                        value={filters.company_type || ''}
                        onChange={(e) => onFilterChange('company_type', e.target.value)}
                        placeholder="Select Company Type"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Status Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company.filter.status')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={statusOptions}
                        value={filters.status || ''}
                        onChange={(e) => onFilterChange('status', e.target.value)}
                        placeholder="Select Status"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Company"
                        createDisabled={utilsLoading}
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                        guideId="company.filters"
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default CompanyFilters;
