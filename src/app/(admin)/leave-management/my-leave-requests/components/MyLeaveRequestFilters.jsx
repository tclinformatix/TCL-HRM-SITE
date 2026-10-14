import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import ResetButton from '@/components/ui/buttons/ResetButton';
import { guideAnchor } from '@/guidance/anchor';

const FIELD_ANCHORS = {
    leave_policy_id: 'my-leave-requests.filters.policy',
    status: 'my-leave-requests.filters.status',
};

const MyLeaveRequestFilters = ({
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
    activeTab = 'requests',
    year = '',
    onYearChange,
}) => {
    const handleRemoveFilter = (key) => {
        if (key === 'year' && onYearChange) {
            onYearChange(String(new Date().getFullYear()));
            return;
        }
        onFilterChange(key, '');
    };

    const currentYear = new Date().getFullYear();
    const yearOptions = [
        { value: String(currentYear + 1), label: String(currentYear + 1) },
        { value: String(currentYear), label: String(currentYear) },
        { value: String(currentYear - 1), label: String(currentYear - 1) },
        { value: String(currentYear - 2), label: String(currentYear - 2) },
        { value: String(currentYear - 3), label: String(currentYear - 3) },
    ];

    const startDateField = fields.find((f) => f.queryParamKey === 'start_date');
    const endDateField = fields.find((f) => f.queryParamKey === 'end_date');

    const startDateValue = startDateField ? startDateField.value : '';
    const endDateValue = endDateField ? endDateField.value : '';

    const dropdownFields = fields.filter(
        (f) => f.queryParamKey !== 'start_date' && f.queryParamKey !== 'end_date'
    );

    const isBalanceTab = activeTab === 'balance';

    return (
        <FilterContainer
            activeFilterCount={isBalanceTab ? (year ? 1 : 0) : activeFilterCount}
            appliedFilters={
                isBalanceTab
                    ? year
                        ? [{ key: 'year', label: 'Year', value: year }]
                        : []
                    : appliedFilters
            }
            onRemoveFilter={handleRemoveFilter}
        >
            {isBalanceTab ? (
                /* Balance Tab Filters: Company & Year */
                <Row className="align-items-end g-2">
                    <Col xs={12} xl={6} lg={6} md={6}>
                        <CompanyFilter
                            options={companyOptions}
                            value={company}
                            onChange={(e) => onCompanyChange(e.target.value)}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>

                    <Col {...guideAnchor('my-leave-requests.filters.year')} xs={12} xl={6} lg={6} md={6}>
                        <UniversalSearchableDropdown
                            label="Year"
                            options={yearOptions}
                            value={year || String(currentYear)}
                            onChange={(e) => onYearChange && onYearChange(e.target.value)}
                            placeholder="Select Year"
                            showIcon={false}
                            disabled={!company}
                            valueKey="value"
                            labelKey="label"
                            isClearable={false}
                        />
                    </Col>
                </Row>
            ) : (
                /* Requests Tab Filters: Company, Policy, Status, Dates */
                <>
                    <Row className="align-items-end g-2">
                        <Col {...guideAnchor('my-leave-requests.filters.company')} xs={12} xl lg md={4}>
                            <CompanyFilter
                                options={companyOptions}
                                value={company}
                                onChange={(e) => onCompanyChange(e.target.value)}
                                valueKey="id"
                                labelKey="name"
                            />
                        </Col>

                        {dropdownFields.map((field) => (
                            <Col xs={12} xl lg md={4} key={field.queryParamKey} {...guideAnchor(FIELD_ANCHORS[field.queryParamKey])}>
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

                    {/* Second Row: Date Range */}
                    <Row className="align-items-end g-2 mt-2">
                        <Col {...guideAnchor('my-leave-requests.filters.start_date')} xs={12} xl={3} lg={3} md={6}>
                            <UniversalDatePicker
                                label="Start Date"
                                value={startDateValue}
                                onChange={(e) => onFilterChange('start_date', e.target.value)}
                                max={endDateValue || undefined}
                                disabled={!company}
                            />
                        </Col>

                        <Col {...guideAnchor('my-leave-requests.filters.end_date')} xs={12} xl={3} lg={3} md={6}>
                            <UniversalDatePicker
                                label="End Date"
                                value={endDateValue}
                                onChange={(e) => onFilterChange('end_date', e.target.value)}
                                min={startDateValue || undefined}
                                disabled={!company}
                            />
                        </Col>
                    </Row>
                </>
            )}

            {/* Filter Action Buttons */}
            <FilterActionButtons
                guideId="my-leave-requests.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Apply for Leave"
                createDisabled={!company}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            />
        </FilterContainer>
    );
};

export default MyLeaveRequestFilters;
