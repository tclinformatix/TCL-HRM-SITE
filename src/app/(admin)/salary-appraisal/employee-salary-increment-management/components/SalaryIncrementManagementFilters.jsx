'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const SalaryIncrementManagementFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    statusOptions = [],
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
    const resolvedStatusOptions = statusOptions?.length
        ? statusOptions
        : statusField?.options || [];

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* 1. Company Selector */}
                <Col xs={12} xl={4} lg={4} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Employee Dropdown (Server Search + Pagination with Load More) */}
                {employeeField && (
                    <Col xs={12} xl={4} lg={4} md={6}>
                        <UniversalSearchableDropdown
                            label={employeeField.label}
                            options={employeeField.options}
                            fetchOptions={employeeField.fetchOptions}
                            value={employeeField.value}
                            initialOption={employeeField.initialOption}
                            initialLabel={employeeField.initialLabel}
                            onChange={(e, payload) => onFilterChange('employee_id', e?.target?.value ?? e, payload)}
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
                <Col xs={12} xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={resolvedStatusOptions}
                        value={statusField ? statusField.value : ''}
                        onChange={(e, payload) => onFilterChange('status', e?.target?.value ?? e, payload)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="New Increment Request"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            />
        </FilterContainer>
    );
};

export default SalaryIncrementManagementFilters;
