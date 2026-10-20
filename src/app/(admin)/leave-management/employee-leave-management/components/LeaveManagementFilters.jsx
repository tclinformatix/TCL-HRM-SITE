import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import ResetButton from '@/components/ui/buttons/ResetButton';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';

const FIELD_ANCHORS = {
    employee_id: 'employee-leave-management.filters.employee',
    leave_policy_id: 'employee-leave-management.filters.policy',
    status: 'employee-leave-management.filters.status',
};

const LeaveManagementFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canExport = false,
    canAuditViewModel = false,
    onCreateClick,
    onExportSummaryClick,
    onOpenHistory,
    utilsLoading = false,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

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
            {/* Dropdown Filters Row */}
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-2 align-items-end">
                <Col {...guideAnchor('employee-leave-management.filters.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {dropdownFields.map((field) => (
                    <Col key={field.queryParamKey} {...guideAnchor(FIELD_ANCHORS[field.queryParamKey])}>
                        <UniversalSearchableDropdown
                            label={field.label}
                            options={field.options || []}
                            value={field.value || ''}
                            onChange={(e, payload) => onFilterChange(field.queryParamKey, e.target.value, payload)}
                            placeholder={field.placeholder || `All ${field.label}`}
                            disabled={field.disabled || !company}
                            fetchOptions={field.fetchOptions}
                            hasMore={field.hasMore}
                            nextUrl={field.nextUrl}
                            showIcon={false}
                            valueKey="value"
                            labelKey="label"
                        />
                    </Col>
                ))}
            </Row>

            {/* Date Range Filters Row */}
            <Row className="align-items-end g-2 mt-2">
                <Col {...guideAnchor('employee-leave-management.filters.start_date')} xs={12} sm={6} md={3} lg={3}>
                    <UniversalDatePicker
                        label="Start Date"
                        value={startDateValue}
                        onChange={(e) => onFilterChange('start_date', e.target.value)}
                        disabled={!company}
                    />
                </Col>

                <Col {...guideAnchor('employee-leave-management.filters.end_date')} xs={12} sm={6} md={3} lg={3}>
                    <UniversalDatePicker
                        label="End Date"
                        value={endDateValue}
                        onChange={(e) => onFilterChange('end_date', e.target.value)}
                        min={startDateValue || undefined}
                        disabled={!company}
                    />
                </Col>
            </Row>

            {/* Action Buttons */}
            <FilterActionButtons
                guideId="employee-leave-management.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Leave Request"
                createDisabled={!company || utilsLoading}
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
            >
                {canExport && (
                    <AppButton {...guideAnchor('employee-leave-management.filters.export_summary')}
                        pill
                        variant="soft-success"
                        size="sm"
                        onClick={onExportSummaryClick}
                        icon="solar:download-minimalistic-broken"
                        disabled={!company || utilsLoading}
                        style={{ height: '34px', fontSize: '12.5px', fontWeight: '600' }}
                    >
                        Export Summary
                    </AppButton>
                )}
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default LeaveManagementFilters;
