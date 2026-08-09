
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React from 'react';
import { Col, Row, Form } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const EmployeeLoanFilters = ({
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

    const today = new Date().toISOString().split('T')[0];
    
    // Find fields explicitly
    const statusField = fields.find((f) => f.queryParamKey === 'status');
    const loanTypeField = fields.find((f) => f.queryParamKey === 'loan_type_id');
    const startDateField = fields.find((f) => f.queryParamKey === 'start_date');
    const endDateField = fields.find((f) => f.queryParamKey === 'end_date');

    const startDateValue = startDateField ? startDateField.value : '';
    const endDateValue = endDateField ? endDateField.value : '';

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="align-items-end g-2">
                {/* Company Filter - Width: 3/12 */}
                <Col xs={12} xl={3} lg={3} md={4}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* Status Filter - Width: 2/12 */}
                {statusField && (
                    <Col xs={12} xl={2} lg={2} md={4}>
                        <UniversalSearchableDropdown
                            label={statusField.label}
                            options={statusField.options}
                            fetchOptions={statusField.fetchOptions}
                            value={statusField.value}
                            onChange={(e, payload) => onFilterChange(statusField.queryParamKey, e.target.value, payload)}
                            placeholder={statusField.placeholder || `All ${statusField.label}`}
                            showIcon={false}
                            disabled={statusField.disabled || !company}
                            valueKey="value"
                            labelKey="label"
                            hasMore={statusField.hasMore}
                            nextUrl={statusField.nextUrl}
                        />
                    </Col>
                )}

                {/* Loan Type Filter - Width: 3/12 */}
                {loanTypeField && (
                    <Col xs={12} xl={3} lg={3} md={4}>
                        <UniversalSearchableDropdown
                            label={loanTypeField.label}
                            options={loanTypeField.options}
                            fetchOptions={loanTypeField.fetchOptions}
                            value={loanTypeField.value}
                            onChange={(e, payload) => onFilterChange(loanTypeField.queryParamKey, e.target.value, payload)}
                            placeholder={loanTypeField.placeholder || `All ${loanTypeField.label}`}
                            showIcon={false}
                            disabled={loanTypeField.disabled || !company}
                            valueKey="value"
                            labelKey="label"
                            hasMore={loanTypeField.hasMore}
                            nextUrl={loanTypeField.nextUrl}
                        />
                    </Col>
                )}

                {/* Start Date Filter - Width: 2/12 */}
                <Col xs={12} xl={2} lg={2} md={6}>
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

                {/* End Date Filter - Width: 2/12 */}
                <Col xs={12} xl={2} lg={2} md={6}>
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
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Loan Request"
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

export default EmployeeLoanFilters;
