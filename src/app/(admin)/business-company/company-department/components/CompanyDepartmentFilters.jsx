'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { guideAnchor } from '@/guidance/anchor';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';

const CompanyDepartmentFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    locationOptions = [],
    departmentTypeOptions = [],
    canCreate = false,
    onCreateClick = () => {},
    onBulkCreateClick = () => {},
    can = {},
    onBulkUpload,
    onBulkHistory,
    canAssign = false,
    onBulkAssignClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) => k !== 'search' && k !== 'company' && k !== 'company_id' && v !== '' && v !== null && v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        if (filters.location_id) {
            const match = locationOptions.find((o) => String(o.value) === String(filters.location_id));
            list.push({
                key: 'location_id',
                label: 'Location',
                value: match?.label || filters.location_id,
            });
        }
        if (filters.department_type_id) {
            const match = departmentTypeOptions.find((o) => String(o.value) === String(filters.department_type_id));
            list.push({
                key: 'department_type_id',
                label: 'Department Type',
                value: match?.label || filters.department_type_id,
            });
        }
        return list;
    }, [filters, locationOptions, departmentTypeOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company-department.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Location Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company-department.filter.location')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Location"
                        options={locationOptions}
                        value={filters.location_id || ''}
                        onChange={(e) => onFilterChange('location_id', e.target.value)}
                        placeholder="All Locations"
                        showIcon={false}
                        disabled={utilsLoading || !company}
                    />
                </Col>

                {/* Department Type Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex" {...guideAnchor('company-department.filter.department_type')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Department Type"
                        options={departmentTypeOptions}
                        value={filters.department_type_id || ''}
                        onChange={(e) => onFilterChange('department_type_id', e.target.value)}
                        placeholder="All Department Types"
                        showIcon={false}
                        disabled={utilsLoading || !company}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="company-department.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Department"
                        createDisabled={utilsLoading || !company}
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    >
                        {canCreate && (
                            <AppButton
                                variant="outline-primary"
                                size="sm"
                                onClick={onBulkCreateClick}
                                {...guideAnchor('company-department.bulk-create-button')}
                                disabled={utilsLoading || !company}
                                icon="solar:documents-minimalistic-broken"
                            >
                                Bulk Create
                            </AppButton>
                        )}
                        <BulkActionsDropdown
                            can={can}
                            onUpload={onBulkUpload || onBulkCreateClick}
                            onHistory={onBulkHistory}
                            disabled={utilsLoading || !company}
                        />
                        {canAssign && (
                            <AppButton
                                variant="outline-info"
                                size="sm"
                                onClick={onBulkAssignClick}
                                {...guideAnchor('company-department.bulk-assign-button')}
                                disabled={utilsLoading || !company}
                                icon="solar:users-group-two-rounded-broken"
                            >
                                Bulk Assign
                            </AppButton>
                        )}
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default CompanyDepartmentFilters;
