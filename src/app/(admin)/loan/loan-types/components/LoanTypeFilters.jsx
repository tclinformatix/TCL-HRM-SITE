import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import {
    REPAYMENT_TYPE_OPTIONS,
    CALCULATION_TYPE_OPTIONS,
    INTEREST_METHOD_OPTIONS,
    MULTIPLE_OPTIONS,
    STATUS_OPTIONS,
} from '../utils/loanTypeConstants';

const LoanTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    fields = {},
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
    const fieldMap = React.useMemo(() => {
        if (!Array.isArray(fields)) return {};
        const map = {};
        fields.forEach((f) => {
            if (f?.queryParamKey) {
                map[f.queryParamKey] = f;
            }
        });
        return map;
    }, [fields]);

    const dropdowns = [
        { key: 'repayment_type', label: 'Repayment Type', placeholder: 'All Repayment Types', fallback: REPAYMENT_TYPE_OPTIONS },
        { key: 'max_loan_calculation_type', label: 'Limit Type', placeholder: 'All Limit Types', fallback: CALCULATION_TYPE_OPTIONS },
        { key: 'interest_method', label: 'Interest Method', placeholder: 'All Methods', fallback: INTEREST_METHOD_OPTIONS },
        { key: 'allow_multiple', label: 'Multiple Loans', placeholder: 'All', fallback: MULTIPLE_OPTIONS },
        { key: 'is_active', label: 'Status', placeholder: 'All Statuses', fallback: STATUS_OPTIONS },
    ];

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {dropdowns.map(({ key, label, placeholder, fallback }) => (
                    <Col key={key} xs={12} sm={6} md={4} lg={2} className="d-flex">
                        <UniversalSearchableDropdown
                            className="h-100 w-100 d-flex flex-column"
                            label={label}
                            options={fieldMap[key]?.options?.length ? fieldMap[key].options : fallback}
                            value={fieldMap[key]?.value || ''}
                            onChange={(e) => onFilterChange(key, e.target.value)}
                            placeholder={placeholder}
                            showIcon={false}
                            disabled={!company}
                        />
                    </Col>
                ))}
            </Row>

            {/* Action buttons strip inside FilterContainer */}
            <FilterActionButtons
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Loan Type"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(LoanTypeFilters);
