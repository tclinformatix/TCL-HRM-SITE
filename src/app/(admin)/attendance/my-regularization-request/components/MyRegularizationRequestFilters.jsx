
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react';
import { Col, Row, Form } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor';
const MyRegularizationRequestFilters = ({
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
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const today = todayDhaka();
    const startDateField = fields.find((f) => f.queryParamKey === 'start_date');
    const endDateField = fields.find((f) => f.queryParamKey === 'end_date');

    const startDateValue = startDateField ? startDateField.value : '';
    const endDateValue = endDateField ? endDateField.value : '';

    const dropdownFields = fields.filter(
        (f) => f.queryParamKey !== 'start_date' && f.queryParamKey !== 'end_date'
    );

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} lg {...guideAnchor('attendance-regularization-request.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {dropdownFields.map((field) => (
                    <Col xs={12} lg key={field.queryParamKey} {...guideAnchor(field.queryParamKey === 'requested_status' ? 'attendance-regularization-request.filter.requested-status' : 'attendance-regularization-request.filter.status')}>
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

                <Col xs={12} lg {...guideAnchor('attendance-regularization-request.filter.start_date')}>
                    <Form.Group>
                        <Form.Label>Start Date</Form.Label>
                        <UniversalDatePicker
                            type="date"
                            value={startDateValue}
                            onChange={(e) => onFilterChange('start_date', e.target.value)}
                            max={endDateValue || today}
                            disabled={!company}
                        />
                    </Form.Group>
                </Col>

                <Col xs={12} lg {...guideAnchor('attendance-regularization-request.filter.end_date')}>
                    <Form.Group>
                        <Form.Label>End Date</Form.Label>
                        <UniversalDatePicker
                            type="date"
                            value={endDateValue}
                            onChange={(e) => onFilterChange('end_date', e.target.value)}
                            min={startDateValue}
                            max={today}
                            disabled={!company}
                        />
                    </Form.Group>
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="attendance-regularization-request.filters"
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="New Request"
                        createDisabled={!company}
                        
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default MyRegularizationRequestFilters;
