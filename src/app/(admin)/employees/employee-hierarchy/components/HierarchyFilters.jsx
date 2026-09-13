import React from 'react';
import { Col, Row } from 'react-bootstrap';
import SearchableFilterDropdown from '@/components/form/SearchableFilterDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';

/**
 * Filter bar for the reporting-hierarchy module.
 *
 * Same structure as `employee-list/components/EmployeeFilters` -- company
 * selector, the cascading dropdowns produced by `useDependencyDropdowns`, then a
 * standard action row.
 */
const HierarchyFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    can = {},
    onCreateClick,
    onOpenHistory,
    onBulkAssign,
    onReassignManager,
    utilsLoading = false,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-2 align-items-end">
                <Col>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {fields.map((field) => {
                    const isStatic = field.apiKey === 'static';

                    return (
                        <Col key={field.queryParamKey}>
                            <SearchableFilterDropdown
                                label={field.label}
                                options={field.options}
                                value={field.value}
                                queryParamKey={field.queryParamKey}
                                onFilterChange={onFilterChange}
                                placeholder={field.placeholder}
                                disabled={field.disabled}
                                isStatic={isStatic}
                                fetchOptions={isStatic ? null : field.fetchOptions}
                                hasMore={field.hasMore}
                                nextUrl={field.nextUrl}
                                emptyText={`No ${field.label.toLowerCase()} found`}
                            />
                        </Col>
                    );
                })}
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showReset
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showCreate={can?.create}
                        onCreate={onCreateClick}
                        createLabel="Add Reporting Line"
                        createDisabled={!company || utilsLoading}
                        showHistory={can?.auditViewModel}
                        onHistory={onOpenHistory}
                    >
                        {can?.update && (
                            <>
                                <AppButton
                                    variant="outline-primary"
                                    onClick={onBulkAssign}
                                    disabled={!company || utilsLoading}
                                    icon="solar:users-group-two-rounded-broken"
                                >
                                    Bulk Assign
                                </AppButton>
                                <AppButton
                                    variant="outline-primary"
                                    onClick={onReassignManager}
                                    disabled={!company || utilsLoading}
                                    icon="solar:transfer-horizontal-broken"
                                >
                                    Reassign Manager
                                </AppButton>
                            </>
                        )}
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default HierarchyFilters;
