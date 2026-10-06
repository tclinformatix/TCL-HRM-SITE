'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const EmployeeSalaryIncrementRequestFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    statusOptions = [],
    status = '',
    onStatusChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onOpenHistory,
}) => {
    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* 1. Global Company Filter */}
                <Col xs={12} xl={3} lg={4} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange?.(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="All Companies"
                    />
                </Col>

                {/* 2. Status Filter */}
                <Col xs={12} xl={3} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={status}
                        onChange={(e) => {
                            const val = e?.target ? e.target.value : e;
                            onStatusChange?.(val);
                        }}
                        placeholder="All Statuses"
                        isStatusDropdown={true}
                        isClearable={true}
                        showIcon={false}
                    />
                </Col>
            </Row>

            {/* Action buttons (Reset, New Request, Model History) */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="New Increment Request"
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(EmployeeSalaryIncrementRequestFilters);
