'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const WorkingLocationTransferManagementFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    employeeOptions = [],
    locationOptions = [],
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
                <Col xs={12} xl={3} lg={3} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={onCompanyChange}
                        disabled={false}
                    />
                </Col>

                {/* 2. Employee Dropdown Filter */}
                <Col xs={12} xl={3} lg={3} md={6}>
                    <UniversalSearchableDropdown
                        label="Employee"
                        options={employeeOptions}
                        value={employeeField?.value || ''}
                        onChange={(e) => onFilterChange?.('employee_id', e.target.value)}
                        placeholder="All Employees"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                        disabled={!company}
                    />
                </Col>

                {/* 3. Current Location Filter */}
                <Col xs={12} xl={2} lg={2} md={6}>
                    <UniversalSearchableDropdown
                        label="Current Location"
                        options={locationOptions}
                        value={currentLocationField?.value || ''}
                        onChange={(e) => onFilterChange?.('current_location', e.target.value)}
                        placeholder="All Current"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                        disabled={!company}
                    />
                </Col>

                {/* 4. Transferred Location Filter */}
                <Col xs={12} xl={2} lg={2} md={6}>
                    <UniversalSearchableDropdown
                        label="Transferred Location"
                        options={locationOptions}
                        value={transferredLocationField?.value || ''}
                        onChange={(e) => onFilterChange?.('transferred_location', e.target.value)}
                        placeholder="All Destination"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                        disabled={!company}
                    />
                </Col>

                {/* 5. Status Filter */}
                <Col xs={12} xl={2} lg={2} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={statusField?.value || ''}
                        onChange={(e) => onFilterChange?.('status', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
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
