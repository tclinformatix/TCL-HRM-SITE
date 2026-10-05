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

const MANAGEMENT_OPTIONS = [
    { value: 'true', label: 'Management' },
    { value: 'false', label: 'Non-Management' },
];

const EXECUTIVE_OPTIONS = [
    { value: 'true', label: 'Executive' },
    { value: 'false', label: 'Non-Executive' },
];

const CompanyDesignationFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    departmentOptions = [],
    canCreate = false,
    onCreateClick = () => {},
    onBulkCreateClick = () => {},
    canAssign = false,
    onBulkAssignClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
    can = {},
    onBulkUpload,
    onBulkHistory,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) =>
                k !== 'search' &&
                k !== 'company' &&
                k !== 'company_id' &&
                k !== 'paginated' &&
                v !== '' &&
                v !== null &&
                v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        if (filters.department_id) {
            const match = departmentOptions.find((o) => String(o.value) === String(filters.department_id));
            list.push({
                key: 'department_id',
                label: 'Department',
                value: match?.label || filters.department_id,
            });
        }
        if (filters.is_management !== undefined && filters.is_management !== '' && filters.is_management !== null) {
            list.push({
                key: 'is_management',
                label: 'Management',
                value: String(filters.is_management) === 'true' ? 'Management' : 'Non-Management',
            });
        }
        if (filters.is_executive !== undefined && filters.is_executive !== '' && filters.is_executive !== null) {
            list.push({
                key: 'is_executive',
                label: 'Executive',
                value: String(filters.is_executive) === 'true' ? 'Executive' : 'Non-Executive',
            });
        }
        return list;
    }, [filters, departmentOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex" {...guideAnchor('designation.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Department Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex" {...guideAnchor('designation.filter.department')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Department"
                        options={departmentOptions}
                        value={filters.department_id || ''}
                        onChange={(e) => onFilterChange('department_id', e.target.value)}
                        placeholder="All Departments"
                        showIcon={false}
                        disabled={utilsLoading || !company}
                    />
                </Col>

                {/* Management Flag Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex" {...guideAnchor('designation.filter.is_management')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Management Role"
                        options={MANAGEMENT_OPTIONS}
                        value={filters.is_management !== undefined ? String(filters.is_management) : ''}
                        onChange={(e) => onFilterChange('is_management', e.target.value)}
                        placeholder="All Roles"
                        showIcon={false}
                        disabled={utilsLoading || !company}
                    />
                </Col>

                {/* Executive Flag Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex" {...guideAnchor('designation.filter.is_executive')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Executive Role"
                        options={EXECUTIVE_OPTIONS}
                        value={filters.is_executive !== undefined ? String(filters.is_executive) : ''}
                        onChange={(e) => onFilterChange('is_executive', e.target.value)}
                        placeholder="All Roles"
                        showIcon={false}
                        disabled={utilsLoading || !company}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="designation.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Designation"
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
                                {...guideAnchor('designation.bulk-create-button')}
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
                                {...guideAnchor('designation.bulk-assign-button')}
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

export default CompanyDesignationFilters;
