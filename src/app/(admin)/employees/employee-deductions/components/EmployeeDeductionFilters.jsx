'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const EmployeeDeductionFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    deductionTypeOptions = [],
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    can = {},
    canAuditViewModel = false,
    onCreateClick,
    onBulkCreateClick,
    onBulkUpload,
    onBulkHistory,
    onOpenHistory,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const deductionTypeField = fields.find(
        (f) => f.queryParamKey === 'deduction_type_id' || f.key === 'deduction_type'
    );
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
                <Col xs={12} xl={3} lg={4} md={6} {...guideAnchor('employee-deductions.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Deduction Type Dropdown */}
                <Col xs={12} xl={3} lg={4} md={6} {...guideAnchor('employee-deductions.filter.type')}>
                    <UniversalSearchableDropdown
                        label="Deduction Type"
                        options={deductionTypeOptions?.length ? deductionTypeOptions : (deductionTypeField?.options || [])}
                        value={deductionTypeField ? deductionTypeField.value : ''}
                        onChange={(e, payload) => onFilterChange('deduction_type_id', e.target.value, payload)}
                        placeholder="All Deduction Types"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                {/* 3. Status Dropdown */}
                <Col xs={12} xl={2} lg={4} md={6} {...guideAnchor('employee-deductions.filter.status')}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={STATUS_OPTIONS}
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
                guideId="employee-deductions.filters"
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Deduction"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            >
                {canCreate && (
                    <AppButton
                        pill
                        variant="soft-primary"
                        size="sm"
                        onClick={onBulkCreateClick}
                        {...guideAnchor('employee-deductions.bulk-assign-button')}
                        disabled={!company}
                        icon="solar:users-group-two-rounded-broken"
                        style={{ height: '34px', fontSize: '12.5px', fontWeight: '600' }}
                    >
                        Bulk Assign
                    </AppButton>
                )}
                <BulkActionsDropdown
                    can={can}
                    onUpload={onBulkUpload}
                    onHistory={onBulkHistory}
                    disabled={!company}
                />
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default React.memo(EmployeeDeductionFilters);
