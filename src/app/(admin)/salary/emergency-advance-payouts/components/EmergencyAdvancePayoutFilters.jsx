import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';

const EmergencyAdvancePayoutFilters = ({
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
    onOpenReports,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            defaultCollapsed={false}
        >
            {/* Filter controls row */}
            <Row className="align-items-end g-2">
                <Col xs={12} xl={3} lg={3} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {fields.map((field) => (
                    <Col xs={12} xl={3} lg={3} md={6} key={field.queryParamKey}>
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

            {/* Action buttons (Reset, Create, History) */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                preActions={onOpenReports ? (
                    <AppButton
                        variant="soft-info"
                        icon="solar:document-text-broken"
                        onClick={onOpenReports}
                        disabled={!company}
                    >
                        Reports
                    </AppButton>
                ) : null}
            />
        </FilterContainer>
    );
};

export default EmergencyAdvancePayoutFilters;
