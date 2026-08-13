import React from 'react';
import { Col, Row, Form } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';

const SalaryAdvanceFilters = ({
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
    canExport = false,
    onExportClick,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const today = new Date().toISOString().split('T')[0];
    const startDateField = fields.find((f) => f.queryParamKey === 'start_date');
    const endDateField = fields.find((f) => f.queryParamKey === 'end_date');

    const startDateValue = startDateField ? startDateField.value : '';
    const endDateValue = endDateField ? endDateField.value : '';

    const dropdownFields = fields.filter(
        (f) => f.queryParamKey !== 'start_date' && 
               f.queryParamKey !== 'end_date' && 
               f.queryParamKey !== 'location_id'
    );

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            {/* First Line of Filters: Company & Custom Dropdowns */}
            <Row className="align-items-end g-2">
                <Col xs={12} xl lg md={4}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {dropdownFields.map((field) => (
                    <Col xs={12} xl lg md={4} key={field.queryParamKey}>
                        <UniversalSearchableDropdown
                            label={field.label}
                            options={field.options}
                            fetchOptions={field.fetchOptions}
                            value={field.value}
                            onChange={(e, payload) => onFilterChange(field.queryParamKey, e.target.value, payload)}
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

            {/* Second Line of Filters: Date Range */}
            <Row className="align-items-end g-2 mt-2">
                <Col xs={12} xl={2} lg={2} md={4}>
                    <UniversalDatePicker
                        label="Start Date"
                        value={startDateValue}
                        onChange={(e) => onFilterChange('start_date', e.target.value)}
                        max={endDateValue || today}
                        disabled={!company}
                    />
                </Col>

                <Col xs={12} xl={2} lg={2} md={4}>
                    <UniversalDatePicker
                        label="End Date"
                        value={endDateValue}
                        onChange={(e) => onFilterChange('end_date', e.target.value)}
                        min={startDateValue}
                        max={today}
                        disabled={!company}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Salary Advance"
                        createDisabled={!company}
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    >
                        {canExport && (
                            <AppButton
                                variant="outline-primary"
                                onClick={onExportClick}
                                disabled={!company}
                                icon="solar:download-minimalistic-broken"
                            >
                                Export Reports
                            </AppButton>
                        )}
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SalaryAdvanceFilters;
