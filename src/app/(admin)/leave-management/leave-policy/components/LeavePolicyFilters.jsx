import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { guideAnchor } from '@/guidance/anchor';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const LeavePolicyFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onOpenHistory,
    utilsLoading = false,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const statusField = fields.find((f) => f.queryParamKey === 'is_active');
    const statusValue = statusField ? statusField.value : '';

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={onResetFilters}
        >
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-2 align-items-end">
                <Col {...guideAnchor('leave-policy.filters.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                <Col {...guideAnchor('leave-policy.filters.status')}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={STATUS_OPTIONS}
                        value={statusValue}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
                        placeholder="All Status"
                        disabled={!company}
                        clearable={true}
                    />
                </Col>
            </Row>

            <FilterActionButtons
                guideId="leave-policy.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Leave Policy"
                createDisabled={!company || utilsLoading}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            />
        </FilterContainer>
    );
};

export default LeavePolicyFilters;
