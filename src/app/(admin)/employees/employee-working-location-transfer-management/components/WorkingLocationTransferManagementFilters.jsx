'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { guideAnchor } from '@/guidance/anchor';

const WorkingLocationTransferManagementFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    statusOptions = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onOpenHistory,
}) => {
    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const currentLocationField = fields.find((f) => f.queryParamKey === 'current_location');
    const transferredLocationField = fields.find((f) => f.queryParamKey === 'transferred_location');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={(key) => onFilterChange?.(key, '')}
        >
            <Row className="align-items-end g-2">
                {/* 1. Global Company Selector */}
                <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-working-location-transfer-management.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={onCompanyChange}
                        disabled={false}
                    />
                </Col>

                {/* 2. Employee Dropdown Filter (Async / Searchable via useDependencyDropdowns) */}
                {employeeField && (
                    <Col xs={12} xl={3} lg={3} md={6} {...guideAnchor('employee-working-location-transfer-management.filter.employee')}>
                        <UniversalSearchableDropdown
                            label={employeeField.label}
                            options={employeeField.options}
                            fetchOptions={employeeField.fetchOptions}
                            value={employeeField.value || ''}
                            initialOption={employeeField.initialOption}
                            initialLabel={employeeField.initialLabel}
                            onChange={(e, payload) => onFilterChange?.('employee_id', e.target.value, payload)}
                            placeholder="All Employees"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={employeeField.hasMore}
                            nextUrl={employeeField.nextUrl}
                            disabled={employeeField.disabled || !company}
                        />
                    </Col>
                )}

                {/* 3. Current Location Filter */}
                {currentLocationField && (
                    <Col xs={12} xl={2} lg={2} md={6} {...guideAnchor('employee-working-location-transfer-management.filter.current_location')}>
                        <UniversalSearchableDropdown
                            label={currentLocationField.label}
                            options={currentLocationField.options}
                            fetchOptions={currentLocationField.fetchOptions}
                            value={currentLocationField.value || ''}
                            initialOption={currentLocationField.initialOption}
                            initialLabel={currentLocationField.initialLabel}
                            onChange={(e, payload) => onFilterChange?.('current_location', e.target.value, payload)}
                            placeholder="All Current"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={currentLocationField.hasMore}
                            nextUrl={currentLocationField.nextUrl}
                            disabled={currentLocationField.disabled || !company}
                        />
                    </Col>
                )}

                {/* 4. Transferred Location Filter */}
                {transferredLocationField && (
                    <Col xs={12} xl={2} lg={2} md={6} {...guideAnchor('employee-working-location-transfer-management.filter.transferred_location')}>
                        <UniversalSearchableDropdown
                            label={transferredLocationField.label}
                            options={transferredLocationField.options}
                            fetchOptions={transferredLocationField.fetchOptions}
                            value={transferredLocationField.value || ''}
                            initialOption={transferredLocationField.initialOption}
                            initialLabel={transferredLocationField.initialLabel}
                            onChange={(e, payload) => onFilterChange?.('transferred_location', e.target.value, payload)}
                            placeholder="All Destination"
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                            hasMore={transferredLocationField.hasMore}
                            nextUrl={transferredLocationField.nextUrl}
                            disabled={transferredLocationField.disabled || !company}
                        />
                    </Col>
                )}

                {/* 5. Status Filter */}
                <Col xs={12} xl={2} lg={2} md={6} {...guideAnchor('employee-working-location-transfer-management.filter.status')}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions?.length ? statusOptions : statusField?.options || []}
                        value={statusField?.value || ''}
                        onChange={(e, payload) => onFilterChange?.('status', e.target.value, payload)}
                        placeholder="All Statuses"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
                guideId="employee-working-location-transfer-management.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="New Transfer Request"
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
            />
        </FilterContainer>
    );
};

export default WorkingLocationTransferManagementFilters;
