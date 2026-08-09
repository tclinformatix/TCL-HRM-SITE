
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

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
    activeFilterCount = 0,
    actions = null,
}) => {
    const locationField = fields.find((f) => f.queryParamKey === 'location_id');
    const departmentField = fields.find((f) => f.queryParamKey === 'department_id');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            onClearFilters={onClearFilters}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} md={3}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {locationField && (
                    <Col xs={12} md={2}>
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
                    <Col xs={12} md={3}>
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

                <Col xs={12} md={2}>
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

                <Col xs={12} md={2}>
                    <Form.Group>
                        <Form.Label className="mb-2">Date <span className="text-danger">*</span></Form.Label>
                        <UniversalDatePicker
                            type="date"
                            value={date}
                            onChange={(e) => onDateChange(e.target.value)}
                            max={new Date().toISOString().split('T')[0]}
                            style={{ height: '38px' }}
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>

            {/* Bottom Actions Row */}
            <div className="d-flex justify-content-end align-items-center mt-2 flex-wrap gap-2">
                <FilterActionButtons
                    showReset={true}
                    onReset={onClearFilters}
                    resetDisabled={activeFilterCount === 0}
                    resetProps={{ style: { height: '32.5px' } }}
                    className="d-flex align-items-center gap-2 flex-wrap pb-0"
                >
                    {actions}
                </FilterActionButtons>
            </div>
        </FilterContainer>
    );
};

export default AttendanceRecordFilters;
