'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import ExportDropdown from '@/components/ui/ExportDropdown';

const HrSalaryAppraisalFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    appraisalTypeOptions = [],
    actionTypeOptions = [],
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    canExport = false,
    canExcelExport = false,
    exportFormat = null,
    onExport,
    onCreateClick,
    onOpenHistory,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const appraisalTypeField = fields.find((f) => f.queryParamKey === 'appraisal_type');
    const actionTypeField = fields.find((f) => f.queryParamKey === 'action_type');
    const appliedStatusField = fields.find((f) => f.queryParamKey === 'is_applied');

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

                {/* 2. Employee Dropdown (Remote Search & Pagination) */}
                {employeeField && (
                    <Col xs={12} xl={3} lg={3} md={6}>
                        <UniversalSearchableDropdown
                            label={employeeField.label || 'Employee'}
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

                {/* 3. Action Type Dropdown (PROMOTION / DEMOTION / SALARY CHANGE) */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Action Type"
                        options={
                            actionTypeOptions?.length
                                ? actionTypeOptions
                                : actionTypeField?.options || []
                        }
                        value={actionTypeField ? actionTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('action_type', e.target.value, payload)}
                        placeholder="All Actions"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Salary Change Dropdown (INCREMENT / DECREMENT / NO CHANGE) */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Salary Change"
                        options={
                            appraisalTypeOptions?.length
                                ? appraisalTypeOptions
                                : appraisalTypeField?.options || []
                        }
                        value={appraisalTypeField ? appraisalTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('appraisal_type', e.target.value, payload)}
                        placeholder="All Salary Changes"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 5. Applied / Scheduled Dropdown */}
                <Col xs={12} xl={2} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={appliedStatusField?.options || []}
                        value={appliedStatusField ? appliedStatusField.value : ''}
                        onChange={(e, payload) => onFilterChange('is_applied', e.target.value, payload)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            {/* Filter Action Buttons Strip */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Promotion / Appraisal"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            >
                {(canExport || canExcelExport) && (
                    <ExportDropdown
                        onExport={onExport}
                        can={{ export: canExport, excel_export: canExcelExport }}
                        exportFormat={exportFormat}
                        disabled={!company}
                    />
                )}
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default HrSalaryAppraisalFilters;
