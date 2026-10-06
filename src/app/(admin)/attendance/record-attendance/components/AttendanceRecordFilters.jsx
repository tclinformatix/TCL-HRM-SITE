
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import ResetButton from '@/components/ui/buttons/ResetButton';
import SlideActionDrawer from '@/components/ui/SlideActionDrawer';

import { todayDhaka } from '@/utils/dhakaDate'
import { guideAnchor } from '@/guidance/anchor'
const AttendanceRecordFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange = () => {},
    statusOptions = [],
    status = '',
    onStatusChange,
    date = '',
    onDateChange,
    onClearFilters,
    appliedFilters = [],
    onRemoveFilter,
    activeFilterCount = 0,
    actions = null,
    preActions = null,
    prefixActions = null,
    createAction = null,
}) => {
    const effectivePreActions = preActions || prefixActions;
    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');

    return (
        // `appliedFilters` is what draws the removable chips in the collapsed header.
        // Every other module passes it; this one did not, so the panel said
        // "Filters 2" and left the user to expand it to find out what those two were.
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearFilters={onClearFilters}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} md={3} {...guideAnchor('record-attendance.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                <Col xs={12} md={2} {...guideAnchor('record-attendance.filter.date')}>
                    <Form.Group>
                        <Form.Label className="mb-2">Date <span className="text-danger">*</span></Form.Label>
                        <UniversalDatePicker
                            type="date"
                            value={date}
                            onChange={(e) => onDateChange(e.target.value)}
                            max={todayDhaka()}
                            style={{ height: '38px' }}
                            required
                        />
                    </Form.Group>
                </Col>

                {locationField && (
                    <Col xs={12} md={2} {...guideAnchor('record-attendance.filter.location')}>
                        <UniversalSearchableDropdown
                            label={locationField.label}
                            options={locationField.options || []}
                            fetchOptions={locationField.fetchOptions}
                            value={locationField.value || ''}
                            onChange={(e) => onFilterChange('location_id', e.target.value)}
                            placeholder={locationField.placeholder}
                            disabled={locationField.disabled}
                            valueKey={locationField.valueKey}
                            labelKey={locationField.labelKey}
                            showIcon={false}
                            required={locationField.required}
                            isClearable
                        />
                    </Col>
                )}

                {departmentField && (
                    <Col xs={12} md={3} {...guideAnchor('record-attendance.filter.department')}>
                        <UniversalSearchableDropdown
                            label={departmentField.label}
                            options={departmentField.options || []}
                            fetchOptions={departmentField.fetchOptions}
                            value={departmentField.value || ''}
                            onChange={(e) => onFilterChange('department_id', e.target.value)}
                            placeholder={departmentField.placeholder}
                            disabled={departmentField.disabled}
                            valueKey={departmentField.valueKey}
                            labelKey={departmentField.labelKey}
                            showIcon={false}
                            required={departmentField.required}
                            isClearable
                        />
                    </Col>
                )}

                <Col xs={12} md={2} {...guideAnchor('record-attendance.filter.status')}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={status}
                        onChange={(e) => onStatusChange(e.target.value)}
                        placeholder="All Status"
                        valueKey="value"
                        labelKey="label"
                        showIcon={false}
                        isClearable
                    />
                </Col>
            </Row>

            {/* Actions Row (extracted outside the card by FilterContainer) */}
            <div className="d-flex justify-content-end align-items-center mt-2 flex-wrap gap-2" data-filter-actions-row="true">
                {effectivePreActions}
                <span className="d-inline-flex" {...guideAnchor('record-attendance.filters.reset')}>
                    <ResetButton
                        variant="outline-secondary"
                        onClick={onClearFilters}
                        disabled={activeFilterCount === 0}
                    />
                </span>
                {createAction}
                <span className="d-inline-flex" {...guideAnchor('record-attendance.filters.more')}>
                    <SlideActionDrawer
                        actions={actions}
                        label="More Actions"
                    />
                </span>
            </div>
        </FilterContainer>
    );
};

export default AttendanceRecordFilters;
