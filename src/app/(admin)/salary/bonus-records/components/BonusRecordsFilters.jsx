import React, { useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';

const DEFAULT_STATUS_OPTIONS = [
    { value: 'PENDING', label: 'Pending Approval' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'PAID', label: 'Paid' },
];

const BonusRecordsFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    fields = [],
    statusOptions = DEFAULT_STATUS_OPTIONS,
    onFilterChange = () => {},
    onResetFilters = () => {},
    onRemoveFilter = () => {},
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onOpenHistory = () => {},
    can = {},
    onBulkUpload,
    onBulkHistory,
}) => {
    // Map fields array by queryParamKey for clean and fast field access
    const fieldMap = useMemo(() => {
        if (!Array.isArray(fields)) return {};
        const map = {};
        fields.forEach((f) => {
            if (f?.queryParamKey) {
                map[f.queryParamKey] = f;
            }
        });
        return map;
    }, [fields]);

    const resolvedStatusOptions = useMemo(() => {
        if (fieldMap.status?.options?.length) {
            return fieldMap.status.options;
        }
        return statusOptions?.length ? statusOptions : DEFAULT_STATUS_OPTIONS;
    }, [fieldMap.status, statusOptions]);

    const employeeField = fieldMap.employee_id;
    const bonusTypeField = fieldMap.bonus_type_id;
    const payPeriodField = fieldMap.pay_period_id;
    const dateFromField = fieldMap.bonus_date_from;
    const dateToField = fieldMap.bonus_date_to;

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="g-2 align-items-stretch">
                {/* 1. Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* 2. Employee Search Dropdown */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Employee"
                        options={employeeField?.options || []}
                        value={employeeField?.value || ''}
                        onChange={(e) => onFilterChange('employee_id', e.target.value)}
                        placeholder={employeeField?.placeholder || (company ? 'All Employees' : 'Select Company first')}
                        showIcon={false}
                        disabled={!company}
                        hasMore={employeeField?.hasMore}
                        fetchOptions={employeeField?.fetchOptions}
                        nextUrl={employeeField?.nextUrl}
                    />
                </Col>

                {/* 3. Bonus Type Dropdown */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Bonus Type"
                        options={bonusTypeField?.options || []}
                        value={bonusTypeField?.value || ''}
                        onChange={(e) => onFilterChange('bonus_type_id', e.target.value)}
                        placeholder={bonusTypeField?.placeholder || (company ? 'All Bonus Types' : 'Select Company first')}
                        showIcon={false}
                        disabled={!company}
                        hasMore={bonusTypeField?.hasMore}
                        fetchOptions={bonusTypeField?.fetchOptions}
                        nextUrl={bonusTypeField?.nextUrl}
                    />
                </Col>

                {/* 4. Pay Period Dropdown */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Pay Period"
                        options={payPeriodField?.options || []}
                        value={payPeriodField?.value || ''}
                        onChange={(e) => onFilterChange('pay_period_id', e.target.value)}
                        placeholder={payPeriodField?.placeholder || (company ? 'All Pay Periods' : 'Select Company first')}
                        showIcon={false}
                        disabled={!company}
                        hasMore={payPeriodField?.hasMore}
                        fetchOptions={payPeriodField?.fetchOptions}
                        nextUrl={payPeriodField?.nextUrl}
                    />
                </Col>

                {/* 5. Status Dropdown */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={resolvedStatusOptions}
                        value={fieldMap.status?.value || ''}
                        onChange={(e) => onFilterChange('status', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 6. Date Range: From Date */}
                <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                    <div className="w-100">
                        <UniversalDatePicker
                            label="Bonus Date From"
                            value={dateFromField?.value || ''}
                            onChange={(e) => onFilterChange('bonus_date_from', e.target.value)}
                            disabled={!company}
                        />
                    </div>
                </Col>

                {/* 7. Date Range: To Date */}
                <Col xs={12} sm={6} md={3} lg={2} className="d-flex">
                    <div className="w-100">
                        <UniversalDatePicker
                            label="Bonus Date To"
                            value={dateToField?.value || ''}
                            onChange={(e) => onFilterChange('bonus_date_to', e.target.value)}
                            disabled={!company}
                        />
                    </div>
                </Col>
            </Row>

            {/* Standard Filter Action Buttons strip */}
            <FilterActionButtons
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Bonus Record"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            >
                <BulkActionsDropdown
                    can={can}
                    onUpload={onBulkUpload}
                    onHistory={onBulkHistory}
                    disabled={!company}
                />
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default React.memo(BonusRecordsFilters);
