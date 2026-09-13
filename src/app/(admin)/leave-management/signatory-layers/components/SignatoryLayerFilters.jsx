'use client';

import React from 'react';
import { Col, Row, Badge } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SignatoryLayerFilters = ({
    companyName = '',
    locationName = '',
    policyName = '',
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onBulkCreateClick,
    onOpenHistory,
    utilsLoading = false,
    onChangeStep,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={onResetFilters}
        >
            <Row className="g-3 align-items-end mb-2">
                {/* Department Filter on the left */}
                <Col xs={12} sm={6} md={4} lg={3}>
                    <UniversalSearchableDropdown
                        label="Select Department"
                        options={departmentField?.options || []}
                        value={departmentField?.value || ''}
                        onChange={(e) => onFilterChange('department_id', e.target.value)}
                        placeholder={departmentField?.placeholder || 'All Departments'}
                        disabled={departmentField?.disabled}
                        clearable={true}
                        fetchOptions={departmentField?.fetchOptions}
                        hasMore={departmentField?.hasMore}
                    />
                </Col>
            </Row>

            <FilterActionButtons
                showCreate={canCreate}
                onCreate={onBulkCreateClick}
                createLabel="Bulk Create Layers"
                createDisabled={utilsLoading}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            />
        </FilterContainer>
    );
};

export default SignatoryLayerFilters;
