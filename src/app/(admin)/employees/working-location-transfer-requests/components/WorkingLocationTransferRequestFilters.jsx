'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { guideAnchor } from '@/guidance/anchor';

const WorkingLocationTransferRequestFilters = ({
    statusOptions = [],
    status = '',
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
                <Col xs={12} xl={4} lg={4} md={6} {...guideAnchor('employee-working-location-transfer-request.filter.status')}>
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
            </Row>

            <FilterActionButtons
                guideId="employee-working-location-transfer-request.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="New Transfer Request"
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
            />
        </FilterContainer>
    );
};

export default WorkingLocationTransferRequestFilters;
