'use client';

import React, { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { guideAnchor } from '@/guidance/anchor';

const EmployeeEncashmentFilters = ({
    statusOptions = [],
    status = '',
    year = '',
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    onCreateClick,
    createDisabled = false,
}) => {
    // Generate selectable years: past 3 years + current year + next year
    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 4; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, []);

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={(key) => onFilterChange?.(key, '')}
        >
            <Row className="align-items-end g-2">
                <Col {...guideAnchor('employee-encashment.filters.status')} xs={12} xl={3} lg={4} md={6}>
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

                <Col {...guideAnchor('employee-encashment.filters.year')} xs={12} xl={3} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Year"
                        options={yearOptions}
                        value={year}
                        onChange={(e) => onFilterChange?.('year', e.target.value)}
                        placeholder="All Years"
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>

            <FilterActionButtons
                guideId="employee-encashment.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Request Encashment"
                createDisabled={createDisabled}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
            />
        </FilterContainer>
    );
};

export default EmployeeEncashmentFilters;
