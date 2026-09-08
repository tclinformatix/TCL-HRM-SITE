'use client';

import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const MyEarlyPayoutsFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    fields,
    onFilterChange,
    onReset,
    onCreate,
    onHistory,
    canCreate = false,
    canAuditViewModel = false,
    activeFilterCount = 0,
}) => {
    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            onReset={onReset}
            defaultCollapsed={false}
        >
            <Row className="g-2">
                <Col xl={4} lg={4} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={onCompanyChange}
                        disabled={companyOptions.length <= 1}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                <Col xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Approved Payroll Run"
                        options={fields?.payroll_run?.options || []}
                        value={fields?.payroll_run?.value || ''}
                        onChange={(e) => onFilterChange('payroll_run', e.target.value)}
                        placeholder={
                            fields?.payroll_run?.loading
                                ? 'Loading payroll runs...'
                                : 'All Payroll Runs'
                        }
                        disabled={!company || fields?.payroll_run?.loading}
                        showIcon={false}
                    />
                </Col>

                <Col xl={4} lg={4} md={6}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={fields?.status?.options || []}
                        value={fields?.status?.value || ''}
                        onChange={(e) => onFilterChange('status', e.target.value)}
                        placeholder="All Status"
                        showIcon={false}
                    />
                </Col>
            </Row>

            <FilterActionButtons
                showReset
                onReset={onReset}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreate}
                createLabel="Request Early Payout"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onHistory}
            />
        </FilterContainer>
    );
};

export default MyEarlyPayoutsFilters;
