'use client';

import React, { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const HREncashmentFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    statusOptions = [],
    year = '',
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onOpenHistory,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    // Generate years dropdown options
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 4; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, []);

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* 1. Company Selector */}
                <Col {...guideAnchor('hr-encashment.filters.company')} xs={12} xl={3} lg={3} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Employee Dropdown (Async / Searchable) */}
                {employeeField && (
                    <Col {...guideAnchor('hr-encashment.filters.employee')} xs={12} xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                            label={employeeField.label}
                            options={employeeField.options}
                            fetchOptions={employeeField.fetchOptions}
                            value={employeeField.value}
                            initialOption={employeeField.initialOption}
                            initialLabel={employeeField.initialLabel}
                            onChange={(e, payload) => onFilterChange('employee_id', e.target.value, payload)}
                            placeholder="All Employees"
                            showIcon={false}
                            disabled={employeeField.disabled || !company}
                            valueKey="value"
                            labelKey="label"
                            hasMore={employeeField.hasMore}
                            nextUrl={employeeField.nextUrl}
                        />
                    </Col>
                )}

                {/* 3. Status Dropdown */}
                <Col {...guideAnchor('hr-encashment.filters.status')} xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions?.length ? statusOptions : (statusField?.options || [])}
                        value={statusField ? statusField.value : ''}
                        onChange={(e, payload) => onFilterChange('status', e.target.value, payload)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Year Dropdown */}
                <Col {...guideAnchor('hr-encashment.filters.year')} xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Year"
                        options={yearOptions}
                        value={year}
                        onChange={(e, payload) => onFilterChange('year', e.target.value, payload)}
                        placeholder="All Years"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
                guideId="hr-encashment.filters"
                showCreate={canCreate}
                createDisabled={!company}
                onCreate={onCreateClick}
                createLabel="Create Encashment Request"
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
            />
        </FilterContainer>
    );
};

export default HREncashmentFilters;
