'use client';

import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const MyEarlyPayoutsFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields,
    onFilterChange,
    onReset,
    onCreate,
    onHistory,
    canCreate = false,
    canAuditViewModel = false,
    activeFilterCount = 0,
}) => {
    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            onReset={onReset}
            defaultCollapsed={false}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} xl={4} lg={4} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        disabled={companyOptions.length <= 1}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {fields.map((field) => (
                    <Col xs={12} xl={4} lg={4} md={6} key={field.queryParamKey}>
                        <UniversalSearchableDropdown
                            label={field.label}
                            options={field.options}
                            fetchOptions={field.fetchOptions}
                            value={field.value}
                            onChange={(e, payload) =>
                                onFilterChange(field.queryParamKey, e.target.value, payload)
                            }
                            placeholder={field.placeholder || `All ${field.label}`}
                            showIcon={false}
                            disabled={field.disabled || !company}
                            valueKey="value"
                            labelKey="label"
                            hasMore={field.hasMore}
                            nextUrl={field.nextUrl}
                        />
                    </Col>
                ))}
            </Row>

            <FilterActionButtons
                showReset
                onReset={onReset}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreate}
                createLabel="Request Early Payout"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onHistory}
            />
        </FilterContainer>
    );
};

export default MyEarlyPayoutsFilters;
