'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const EmployeeInvestmentRequestFilters = ({
    statusOptions = [],
    investmentTypeOptions = [],
    fiscalYearOptions = [],
    status = '',
    investmentType = '',
    fiscalYear = '',
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    onCreateClick,
}) => {
    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={(key) => onFilterChange?.(key, '')}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={status}
                        onChange={(e) => onFilterChange?.('status', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                <Col xs={12} xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Investment Type"
                        options={investmentTypeOptions}
                        value={investmentType}
                        onChange={(e) => onFilterChange?.('investment_type', e.target.value)}
                        placeholder="All Investment Types"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                <Col xs={12} xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Fiscal Year"
                        options={fiscalYearOptions}
                        value={fiscalYear}
                        onChange={(e) => onFilterChange?.('fiscal_year', e.target.value)}
                        placeholder="All Fiscal Years"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Request Investment"
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
            />
        </FilterContainer>
    );
};

export default EmployeeInvestmentRequestFilters;
