import React, { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const DEFAULT_CALCULATION_TYPES = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Salary' },
    { value: 'PERFORMANCE', label: 'Performance Based' },
];

const TAXABLE_OPTIONS = [
    { value: 'true', label: 'Taxable' },
    { value: 'false', label: 'Non-Taxable' },
];

const RECURRING_OPTIONS = [
    { value: 'true', label: 'Recurring' },
    { value: 'false', label: 'One-Time' },
];

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const BonusTypesFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    fields = {},
    calculationTypeOptions = DEFAULT_CALCULATION_TYPES,
    onFilterChange = () => {},
    onResetFilters = () => {},
    onRemoveFilter = () => {},
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onOpenHistory = () => {},
}) => {
    // Map fields array by queryParamKey for clean and fast field access
    const fieldMap = useMemo(() => {
        if (!Array.isArray(fields)) return {};
        const map = {};
        fields.forEach((f) => {
            if (f?.queryParamKey) {
                map[f.queryParamKey] = f;
            }
        });
        return map;
    }, [fields]);

    const resolvedCalcOptions = useMemo(() => {
        if (fieldMap.calculation_type?.options?.length) {
            return fieldMap.calculation_type.options;
        }
        return calculationTypeOptions?.length ? calculationTypeOptions : DEFAULT_CALCULATION_TYPES;
    }, [fieldMap.calculation_type, calculationTypeOptions]);

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="g-2 align-items-stretch">
                {/* 1. Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* 2. Calculation Type Filter */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Calculation Type"
                        options={resolvedCalcOptions}
                        value={fieldMap.calculation_type?.value || ''}
                        onChange={(e) => onFilterChange('calculation_type', e.target.value)}
                        placeholder="All Calculation Types"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 3. Taxable Status Filter */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Tax Treatment"
                        options={TAXABLE_OPTIONS}
                        value={fieldMap.is_taxable?.value || ''}
                        onChange={(e) => onFilterChange('is_taxable', e.target.value)}
                        placeholder="All Tax Treatment"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 4. Recurring Status Filter */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Recurrence"
                        options={RECURRING_OPTIONS}
                        value={fieldMap.is_recurring?.value || ''}
                        onChange={(e) => onFilterChange('is_recurring', e.target.value)}
                        placeholder="All Recurrence"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 5. Active Status Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={STATUS_OPTIONS}
                        value={fieldMap.is_active?.value || ''}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>
            </Row>

            {/* Standard Filter Action Buttons strip */}
            <FilterActionButtons
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Bonus Type"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(BonusTypesFilters);
