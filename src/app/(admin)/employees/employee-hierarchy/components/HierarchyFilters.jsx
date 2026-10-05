import React from 'react';
import { Col, Row } from 'react-bootstrap';
import SearchableFilterDropdown from '@/components/form/SearchableFilterDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';

/**
 * Filter bar for the reporting-hierarchy module.
 *
 * Same structure as `employee-list/components/EmployeeFilters` -- company
 * selector, the cascading dropdowns produced by `useDependencyDropdowns`, then a
 * standard action row.
 */
// Literal strings so the guide anchor check can find them in the source.
const FILTER_ANCHORS = {
  location_id: 'employee-hierarchy.filter.location',
  department_id: 'employee-hierarchy.filter.department',
  designation_id: 'employee-hierarchy.filter.designation',
  employee_id: 'employee-hierarchy.filter.employee',
};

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
                <Col {...guideAnchor('employee-hierarchy.filter.company')}>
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
                        <Col key={field.queryParamKey} {...guideAnchor(FILTER_ANCHORS[field.queryParamKey])}>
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
                        guideId="employee-hierarchy.filters"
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
                                    {...guideAnchor('employee-hierarchy.bulk-assign-button')}
                                    disabled={!company || utilsLoading}
                                    icon="solar:users-group-two-rounded-broken"
                                >
                                    Bulk Assign
                                </AppButton>
                                <AppButton
                                    variant="outline-primary"
                                    onClick={onReassignManager}
                                    {...guideAnchor('employee-hierarchy.reassign-button')}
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
