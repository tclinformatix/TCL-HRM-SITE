import React from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import { guideAnchor } from '@/guidance/anchor';

const WorkShiftFilters = ({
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

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} md={3} {...guideAnchor('workshifts.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {fields.map((field) => (
                    <Col xs={12} md={3} key={field.queryParamKey} {...guideAnchor(field.queryParamKey === 'location_id' ? 'workshifts.filter.location' : 'workshifts.filter.department')}>
                        <UniversalSearchableDropdown
                            label={field.label}
                            options={field.options}
                            fetchOptions={field.fetchOptions}
                            value={field.value}
                            onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
                            placeholder={field.placeholder}
                            showIcon={false}
                            disabled={field.disabled}
                            valueKey="value"
                            labelKey="label"
                            hasMore={field.hasMore}
                            nextUrl={field.nextUrl}
                        />
                    </Col>
                ))}
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="workshifts.filters"
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Work Shift"
                        createDisabled={!company || utilsLoading}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default WorkShiftFilters;
