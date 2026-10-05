'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const IndustryFilters = ({
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    industryTypeOptions = [],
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
        if (filters.industry_type) {
            const match = industryTypeOptions.find((o) => String(o.value) === String(filters.industry_type));
            list.push({
                key: 'industry_type',
                label: 'Industry Type',
                value: match?.label || filters.industry_type,
            });
        }
        return list;
    }, [filters, industryTypeOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Industry Type Dropdown Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('industry.filter.industry_type')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Industry Type"
                        options={industryTypeOptions}
                        value={filters.industry_type || ''}
                        onChange={(e) => onFilterChange('industry_type', e.target.value)}
                        placeholder="Select Industry Type"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="industry.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Industry"
                        createDisabled={utilsLoading}
                        showReset={true}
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

export default IndustryFilters;
