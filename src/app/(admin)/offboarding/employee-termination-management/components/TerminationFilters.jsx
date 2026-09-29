'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const TerminationFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    statusOptions = [],
    terminationTypeOptions = [],
    terminationReasonOptions = [],
    noticePeriodTypeOptions = [],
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
    const terminationTypeField = fields.find((f) => f.queryParamKey === 'termination_type');
    const terminationReasonField = fields.find((f) => f.queryParamKey === 'termination_reason');
    const noticePeriodTypeField = fields.find((f) => f.queryParamKey === 'notice_period_type');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* 1. Company Selector */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Employee Dropdown (Searchable / Async) */}
                {employeeField && (
                    <Col xs={12} xl={2} lg={3} md={6}>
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

                {/* 3. Termination Type Dropdown */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Termination Type"
                        options={terminationTypeOptions?.length ? terminationTypeOptions : (terminationTypeField?.options || [])}
                        value={terminationTypeField ? terminationTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('termination_type', e.target.value, payload)}
                        placeholder="All Types"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Termination Reason Dropdown */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Reason"
                        options={terminationReasonOptions?.length ? terminationReasonOptions : (terminationReasonField?.options || [])}
                        value={terminationReasonField ? terminationReasonField.value : ''}
                        onChange={(e, payload) => onFilterChange('termination_reason', e.target.value, payload)}
                        placeholder="All Reasons"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 5. Notice Period Type Dropdown */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Notice Type"
                        options={noticePeriodTypeOptions?.length ? noticePeriodTypeOptions : (noticePeriodTypeField?.options || [])}
                        value={noticePeriodTypeField ? noticePeriodTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('notice_period_type', e.target.value, payload)}
                        placeholder="All Notice Types"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 6. Status Dropdown */}
                <Col xs={12} xl={2} lg={3} md={6}>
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
            </Row>

            {/* Filter Action Buttons strip */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Termination"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(TerminationFilters);
