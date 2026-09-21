'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CompanyLocationFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    locationTypeOptions = [],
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
        if (filters.location_type) {
            const match = locationTypeOptions.find((o) => String(o.value) === String(filters.location_type));
            list.push({
                key: 'location_type',
                label: 'Location Type',
                value: match?.label || filters.location_type,
            });
        }
        if (filters.is_active !== undefined && filters.is_active !== '') {
            const isActive = String(filters.is_active) === 'true';
            list.push({
                key: 'is_active',
                label: 'Status',
                value: isActive ? 'Active' : 'Inactive',
            });
        }
        return list;
    }, [filters, locationTypeOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    const statusOptions = [
        { value: 'true', label: 'Active' },
        { value: 'false', label: 'Inactive' },
    ];

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Location Type Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Location Type"
                        options={locationTypeOptions}
                        value={filters.location_type || ''}
                        onChange={(e) => onFilterChange('location_type', e.target.value)}
                        placeholder="Select Location Type"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Active / Inactive Status Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={statusOptions}
                        value={filters.is_active || ''}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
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
                        createLabel="Create Location"
                        createDisabled={utilsLoading || !company}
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

export default CompanyLocationFilters;
