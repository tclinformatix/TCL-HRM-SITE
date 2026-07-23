import React from 'react';
import { Col, Row, Form } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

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
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    // Extract employee field configuration
    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');

    // Get current date for limits
    const today = new Date().toISOString().split('T')[0];

    // Find the current values for dates and status
    const statusField = fields.find((f) => f.queryParamKey === 'status');
    const startDateField = fields.find((f) => f.queryParamKey === 'start_date');
    const endDateField = fields.find((f) => f.queryParamKey === 'end_date');

    const statusValue = statusField ? statusField.value : '';
    const startDateValue = startDateField ? startDateField.value : '';
    const endDateValue = endDateField ? endDateField.value : '';

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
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

                {employeeField && (
                    <Col xs={12} md={3}>
                        <UniversalSearchableDropdown
                            label={employeeField.label}
                            options={employeeField.options}
                            fetchOptions={employeeField.fetchOptions}
                            value={employeeField.value}
                            onChange={(e) => onFilterChange('employee_id', e.target.value)}
                            placeholder={employeeField.placeholder}
                            showIcon={false}
                            disabled={employeeField.disabled}
                            valueKey="value"
                            labelKey="label"
                            hasMore={employeeField.hasMore}
                            nextUrl={employeeField.nextUrl}
                        />
                    </Col>
                )}

                <Col xs={12} md={2}>
                    <Form.Group>
                        <Form.Label>Start Date</Form.Label>
                        <Form.Control
                            type="date"
                            value={startDateValue}
                            onChange={(e) => onFilterChange('start_date', e.target.value)}
                            max={endDateValue || today}
                            disabled={!company}
                        />
                    </Form.Group>
                </Col>

                <Col xs={12} md={2}>
                    <Form.Group>
                        <Form.Label>End Date</Form.Label>
                        <Form.Control
                            type="date"
                            value={endDateValue}
                            onChange={(e) => onFilterChange('end_date', e.target.value)}
                            min={startDateValue}
                            max={today}
                            disabled={!company}
                        />
                    </Form.Group>
                </Col>

                <Col xs={12} md={2}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={[
                            { value: 'PENDING', label: 'Pending' },
                            { value: 'APPROVED', label: 'Approved' },
                            { value: 'PAID', label: 'Paid' },
                            { value: 'RECOVERED', label: 'Recovered' },
                            { value: 'REJECTED', label: 'Rejected' },
                            { value: 'CANCELLED', label: 'Cancelled' }
                        ]}
                        value={statusValue}
                        onChange={(e) => onFilterChange('status', e.target.value)}
                        placeholder="All Status"
                        disabled={!company}
                        showIcon={false}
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
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SalaryAdvanceFilters;
