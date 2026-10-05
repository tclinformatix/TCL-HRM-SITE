'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { guideAnchor } from '@/guidance/anchor';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const EmployeeSalaryStructureFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    statusOptions = STATUS_OPTIONS,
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
    const salaryStructureField = fields.find((f) => f.queryParamKey === 'salary_structure_id');
    const statusField = fields.find((f) => f.queryParamKey === 'is_active');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* 1. Company Selector */}
                <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-salary-structures.filter.company')}>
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
                    <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-salary-structures.filter.employee')}>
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

                {/* 3. Salary Structure Dropdown (dependent on Company) */}
                {salaryStructureField && (
                    <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-salary-structures.filter.salary_structure')}>
                        <UniversalSearchableDropdown
                            label={salaryStructureField.label}
                            options={salaryStructureField.options}
                            fetchOptions={salaryStructureField.fetchOptions}
                            value={salaryStructureField.value}
                            initialOption={salaryStructureField.initialOption}
                            initialLabel={salaryStructureField.initialLabel}
                            onChange={(e, payload) => onFilterChange('salary_structure_id', e.target.value, payload)}
                            placeholder="All Salary Structures"
                            showIcon={false}
                            disabled={salaryStructureField.disabled || !company}
                            valueKey="value"
                            labelKey="label"
                            hasMore={salaryStructureField.hasMore}
                            nextUrl={salaryStructureField.nextUrl}
                        />
                    </Col>
                )}

                {/* 4. Status Dropdown (Active / Inactive) */}
                <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-salary-structures.filter.status')}>
                    <UniversalSearchableDropdown
                        label={statusField?.label || 'Status'}
                        options={statusOptions}
                        value={statusField ? statusField.value : ''}
                        onChange={(e, payload) => onFilterChange('is_active', e.target.value, payload)}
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
                guideId="employee-salary-structures.filters"
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Assign Salary Structure"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(EmployeeSalaryStructureFilters);
