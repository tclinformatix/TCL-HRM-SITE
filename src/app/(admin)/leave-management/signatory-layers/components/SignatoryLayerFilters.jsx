import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const SignatoryLayerFilters = ({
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

    const policyField = fields.find((f) => f.queryParamKey === 'policy_id');
    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={onResetFilters}
        >
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-2 align-items-end">
                {/* 1. Company Filter */}
                <Col>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Leave Policy Filter */}
                <Col>
                    <UniversalSearchableDropdown
                        label="Leave Policy"
                        options={policyField?.options || []}
                        value={policyField?.value || ''}
                        onChange={(e) => onFilterChange('policy_id', e.target.value)}
                        placeholder={policyField?.placeholder || 'All Leave Policies'}
                        disabled={!company || policyField?.disabled}
                        clearable={true}
                        fetchOptions={policyField?.fetchOptions}
                        hasMore={policyField?.hasMore}
                    />
                </Col>

                {/* 3. Location Filter */}
                <Col>
                    <UniversalSearchableDropdown
                        label="Location"
                        options={locationField?.options || []}
                        value={locationField?.value || ''}
                        onChange={(e) => onFilterChange('location_id', e.target.value)}
                        placeholder={locationField?.placeholder || 'All Locations'}
                        disabled={!company || locationField?.disabled}
                        clearable={true}
                        fetchOptions={locationField?.fetchOptions}
                        hasMore={locationField?.hasMore}
                    />
                </Col>

                {/* 4. Department Filter */}
                <Col>
                    <UniversalSearchableDropdown
                        label="Department"
                        options={departmentField?.options || []}
                        value={departmentField?.value || ''}
                        onChange={(e) => onFilterChange('department_id', e.target.value)}
                        placeholder={departmentField?.placeholder || 'All Departments'}
                        disabled={!company || departmentField?.disabled}
                        clearable={true}
                        fetchOptions={departmentField?.fetchOptions}
                        hasMore={departmentField?.hasMore}
                    />
                </Col>
            </Row>

            <FilterActionButtons
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Signatory Layer"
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

export default SignatoryLayerFilters;
