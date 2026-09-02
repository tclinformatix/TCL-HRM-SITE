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
                {/* 1. Active Context Summary Badges */}
                <Col xs={12} lg={7} xl={8}>
                    <div className="d-flex flex-column gap-1.5">
                        <span className="fs-12 fw-medium text-muted">Active Hierarchy Context:</span>

                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {companyName && (
                                <Badge
                                    bg="primary"
                                    className="bg-opacity-10 text-primary border border-primary border-opacity-25 py-2 px-3 rounded-2 d-inline-flex align-items-center gap-1.5 cursor-pointer hover-shadow-sm transition-all"
                                    onClick={() => onChangeStep && onChangeStep(1)}
                                    title="Click to switch Company"
                                    style={{ cursor: 'pointer' }}
                                >
                                    <IconifyIcon icon="solar:buildings-3-broken" className="fs-14" />
                                    <span className="fw-medium">{companyName}</span>
                                    <IconifyIcon icon="solar:pen-2-broken" className="fs-12 ms-1 text-primary opacity-75" />
                                </Badge>
                            )}

                            {locationName && (
                                <Badge
                                    bg="info"
                                    className="bg-opacity-10 text-info border border-info border-opacity-25 py-2 px-3 rounded-2 d-inline-flex align-items-center gap-1.5 cursor-pointer hover-shadow-sm transition-all"
                                    onClick={() => onChangeStep && onChangeStep(2)}
                                    title="Click to switch Location"
                                    style={{ cursor: 'pointer' }}
                                >
                                    <IconifyIcon icon="solar:point-on-map-broken" className="fs-14" />
                                    <span className="fw-medium">{locationName}</span>
                                    <IconifyIcon icon="solar:pen-2-broken" className="fs-12 ms-1 text-info opacity-75" />
                                </Badge>
                            )}

                            {policyName && (
                                <Badge
                                    bg="success"
                                    className="bg-opacity-10 text-success border border-success border-opacity-25 py-2 px-3 rounded-2 d-inline-flex align-items-center gap-1.5 cursor-pointer hover-shadow-sm transition-all"
                                    onClick={() => onChangeStep && onChangeStep(3)}
                                    title="Click to switch Leave Policy"
                                    style={{ cursor: 'pointer' }}
                                >
                                    <IconifyIcon icon="solar:document-text-broken" className="fs-14" />
                                    <span className="fw-medium">{policyName}</span>
                                    <IconifyIcon icon="solar:pen-2-broken" className="fs-12 ms-1 text-success opacity-75" />
                                </Badge>
                            )}
                        </div>
                    </div>
                </Col>

                {/* 2. Department Filter */}
                <Col xs={12} sm={6} lg={5} xl={4}>
                    <UniversalSearchableDropdown
                        label="Filter by Signatory Department"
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
                preActions={
                    canCreate && (
                        <AppButton
                            pill
                            variant="outline-primary"
                            size="sm"
                            onClick={onBulkCreateClick}
                            disabled={utilsLoading}
                            icon="solar:layers-minimalistic-broken"
                            style={{ height: '34px', fontSize: '12.5px', fontWeight: '600' }}
                        >
                            Bulk Create Layers
                        </AppButton>
                    )
                }
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Signatory Layer"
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
