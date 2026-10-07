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
    approvalStatusOptions = [],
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
    const approvalStatusField = fields.find((f) => f.queryParamKey === 'approval_status');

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

                {/* 3. Appraisal Type Dropdown (INCREMENT / DECREMENT) */}
                <Col xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Appraisal Type"
                        options={
                            appraisalTypeOptions?.length
                                ? appraisalTypeOptions
                                : appraisalTypeField?.options || []
                        }
                        value={appraisalTypeField ? appraisalTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('appraisal_type', e.target.value, payload)}
                        placeholder="All Appraisal Types"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 4. Approval Status Dropdown */}
                <Col xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Approval Status"
                        options={
                            approvalStatusOptions?.length
                                ? approvalStatusOptions
                                : approvalStatusField?.options || []
                        }
                        value={approvalStatusField ? approvalStatusField.value : ''}
                        onChange={(e, payload) => onFilterChange('approval_status', e.target.value, payload)}
                        placeholder="All Approval Statuses"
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
                createLabel="Create Salary Appraisal"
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
