'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { guideAnchor } from '@/guidance/anchor';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { ID_FORMAT_CHOICES } from '../utils/employeeIdSettingsApi';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const EmployeeIdSettingsFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    formatOptions = ID_FORMAT_CHOICES,
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) =>
                k !== 'search' &&
                k !== 'company' &&
                k !== 'company_id' &&
                v !== '' &&
                v !== null &&
                v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        if (filters.id_format) {
            const match = formatOptions.find((o) => o.value === filters.id_format);
            list.push({
                key: 'id_format',
                label: 'ID Format',
                value: match?.label || filters.id_format,
            });
        }
        if (filters.is_active !== undefined && filters.is_active !== '') {
            list.push({
                key: 'is_active',
                label: 'Status',
                value: String(filters.is_active) === 'true' ? 'Active' : 'Inactive',
            });
        }
        return list;
    }, [filters, formatOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('employee-id-settings.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* ID Format Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('employee-id-settings.filter.id_format')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="ID Format"
                        options={formatOptions}
                        value={filters.id_format || ''}
                        onChange={(e) => onFilterChange('id_format', e.target.value)}
                        placeholder="All Formats"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Status Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('employee-id-settings.filter.status')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={STATUS_OPTIONS}
                        value={filters.is_active !== undefined ? String(filters.is_active) : ''}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="employee-id-settings.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create ID Settings"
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

export default EmployeeIdSettingsFilters;
