'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const EmployeeInvestmentManagementFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    statusOptions = [],
    fiscalYearOptions = [],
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
    const fiscalYearField = fields.find((f) => f.queryParamKey === 'fiscal_year');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    const resolvedFiscalYearOptions = fiscalYearOptions?.length
        ? fiscalYearOptions
        : fiscalYearField?.options || [];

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
                <Col xs={12} xl={3} lg={3} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Employee Dropdown (Async / Searchable dependent on Company) */}
                {employeeField && (
                    <Col xs={12} xl={3} lg={3} md={6}>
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

                {/* 3. Fiscal Year Dropdown */}
                <Col xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Fiscal Year"
                        options={resolvedFiscalYearOptions}
                        value={fiscalYearField ? fiscalYearField.value : ''}
                        onChange={(e, payload) => onFilterChange('fiscal_year', e.target.value, payload)}
                        placeholder="All Fiscal Years"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Status Dropdown */}
                <Col xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Declaration Status"
                        options={resolvedStatusOptions}
                        value={statusField ? statusField.value : ''}
                        onChange={(e, payload) => onFilterChange('status', e.target.value, payload)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            {/* Filter Action Buttons strip */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Investment"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(EmployeeInvestmentManagementFilters);
