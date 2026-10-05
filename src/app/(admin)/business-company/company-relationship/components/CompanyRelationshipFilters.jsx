'use client';

import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { guideAnchor } from '@/guidance/anchor';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { RELATIONSHIP_TYPES } from '../utils/companyRelationshipApi';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active Only' },
    { value: 'false', label: 'Expired / Inactive' },
];

const CompanyRelationshipFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    filters = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    typeOptions = RELATIONSHIP_TYPES,
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
    viewMode = 'table',
    onViewModeChange = () => {},
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) =>
                k !== 'search' &&
                k !== 'company' &&
                k !== 'company_id' &&
                v !== '' &&
                v !== null &&
                v !== undefined
        ).length;
    }, [filters]);

    const appliedFilters = useMemo(() => {
        const list = [];
        if (filters.relationship_type) {
            const match = typeOptions.find((o) => o.value === filters.relationship_type);
            list.push({
                key: 'relationship_type',
                label: 'Relationship Type',
                value: match?.label || filters.relationship_type,
            });
        }
        if (filters.is_active !== undefined && filters.is_active !== '') {
            list.push({
                key: 'is_active',
                label: 'Status',
                value: String(filters.is_active) === 'true' ? 'Active Only' : 'Expired / Inactive',
            });
        }
        return list;
    }, [filters, typeOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    const viewSwitcherPill = (
        <div
            className="d-inline-flex align-items-center p-0.5 bg-body-tertiary border rounded-pill me-auto"
            style={{ padding: '2px', height: '34px' }}
            role="group"
            aria-label="View Mode Switcher"
        >
            <button
                type="button"
                className={`btn btn-sm rounded-pill d-flex align-items-center gap-1.5 px-3 border-0 transition-all ${
                    viewMode === 'table'
                        ? 'btn-primary shadow-sm text-white fw-semibold'
                        : 'btn-link text-body text-decoration-none'
                }`}
                style={{ height: '28px', fontSize: '12px' }}
                onClick={() => onViewModeChange('table')}
                {...guideAnchor('company-relationship.view-table')}
            >
                <IconifyIcon icon="solar:list-check-bold" className="fs-14" />
                <span>Table View</span>
            </button>
            <button
                type="button"
                className={`btn btn-sm rounded-pill d-flex align-items-center gap-1.5 px-3 border-0 transition-all ${
                    viewMode === 'hierarchy'
                        ? 'btn-primary shadow-sm text-white fw-semibold'
                        : 'btn-link text-body text-decoration-none'
                }`}
                style={{ height: '28px', fontSize: '12px' }}
                onClick={() => onViewModeChange('hierarchy')}
                {...guideAnchor('company-relationship.view-tree')}
            >
                <IconifyIcon icon="solar:diagram-up-bold" className="fs-14" />
                <span>Hierarchy Tree</span>
            </button>
        </div>
    );

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="g-2 align-items-stretch">
                {/* Global Company Filter */}
                <Col xs={12} sm={6} md={4} className="d-flex" {...guideAnchor('company-relationship.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        label="Company"
                        required={true}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Relationship Type Filter */}
                <Col xs={12} sm={6} md={4} className="d-flex" {...guideAnchor('company-relationship.filter.relationship_type')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Relationship Type"
                        options={typeOptions}
                        value={filters.relationship_type || ''}
                        onChange={(e) => onFilterChange('relationship_type', e.target.value)}
                        placeholder="All Relationship Types"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>

                {/* Status Filter */}
                <Col xs={12} sm={6} md={4} className="d-flex" {...guideAnchor('company-relationship.filter.status')}>
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Validity Status"
                        options={STATUS_OPTIONS}
                        value={filters.is_active !== undefined ? String(filters.is_active) : ''}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={utilsLoading}
                    />
                </Col>
            </Row>

            {/* Action Buttons Row */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="company-relationship.filters"
                        preActions={viewSwitcherPill}
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Relationship"
                        createDisabled={utilsLoading || !company}
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default CompanyRelationshipFilters;

