import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';

const LeaveBalanceFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canUpdate = false,
    canAuditViewModel = false,
    onCreateClick,
    onBulkCarryForward,
    onOpenHistory,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    const currentYear = new Date().getFullYear();
    const yearOptions = useMemo(() => {
        const years = [];
        for (let y = currentYear + 1; y >= currentYear - 4; y--) {
            years.push({ value: String(y), label: String(y) });
        }
        return years;
    }, [currentYear]);

    const yearField = fields.find((f) => f.name === 'year' || f.queryParamKey === 'year');
    const policyField = fields.find((f) => f.name === 'policy' || f.queryParamKey === 'leave_policy_id');
    const employeeField = fields.find((f) => f.name === 'employee' || f.queryParamKey === 'employee_id');

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
            onClearFilters={onResetFilters}
        >
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-2 align-items-end">
                {/* 1. Company Filter */}
                <Col {...guideAnchor('leave-balance.filters.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>

                {/* 2. Year Filter */}
                <Col {...guideAnchor('leave-balance.filters.year')}>
                    <UniversalSearchableDropdown
                        label="Year"
                        options={yearOptions}
                        value={yearField?.value || ''}
                        onChange={(e) => onFilterChange('year', e.target.value)}
                        placeholder="All Years"
                        disabled={!company}
                        clearable={true}
                    />
                </Col>

                {/* 3. Leave Policy Filter */}
                <Col {...guideAnchor('leave-balance.filters.policy')}>
                    <UniversalSearchableDropdown
                        label="Leave Policy"
                        options={policyField?.options || []}
                        value={policyField?.value || ''}
                        onChange={(e) => onFilterChange('leave_policy_id', e.target.value)}
                        placeholder={policyField?.placeholder || 'All Leave Policies'}
                        disabled={!company || policyField?.disabled}
                        clearable={true}
                        fetchOptions={policyField?.fetchOptions}
                        hasMore={policyField?.hasMore}
                    />
                </Col>

                {/* 4. Employee Filter */}
                <Col {...guideAnchor('leave-balance.filters.employee')}>
                    <UniversalSearchableDropdown
                        label="Employee"
                        options={employeeField?.options || []}
                        value={employeeField?.value || ''}
                        onChange={(e) => onFilterChange('employee_id', e.target.value)}
                        placeholder={employeeField?.placeholder || 'All Employees'}
                        disabled={!company || employeeField?.disabled}
                        clearable={true}
                        fetchOptions={employeeField?.fetchOptions}
                        hasMore={employeeField?.hasMore}
                    />
                </Col>
            </Row>

            <FilterActionButtons
                guideId="leave-balance.filters"
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Leave Balance"
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                className="mt-2"
            >
                {canUpdate && (
                    <AppButton {...guideAnchor('leave-balance.filters.bulk_carry_forward')}
                        pill
                        variant="soft-warning"
                        size="sm"
                        onClick={onBulkCarryForward}
                        icon="solar:restart-circle-broken"
                        style={{ height: '34px', fontSize: '12.5px', fontWeight: '600' }}
                    >
                        Bulk Carry Forward
                    </AppButton>
                )}
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default LeaveBalanceFilters;
