import React from 'react';
import { Col, Row } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const PayrollGroupFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    status = '',
    onStatusChange = () => {},
    onResetFilters = () => {},
    onRemoveFilter = () => {},
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onOpenHistory = () => {},
}) => (
    <FilterContainer
        activeFilterCount={activeFilterCount}
        appliedFilters={appliedFilters}
        onRemoveFilter={onRemoveFilter}
        onClearAll={onResetFilters}
    >
        <Row className="g-2 align-items-stretch">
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
            <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                <UniversalSearchableDropdown
                    className="h-100 w-100 d-flex flex-column"
                    label="Status"
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={(e) => onStatusChange(e.target.value)}
                    placeholder="All Statuses"
                    showIcon={false}
                    disabled={!company}
                />
            </Col>
        </Row>
        <FilterActionButtons
            showReset
            onReset={onResetFilters}
            resetDisabled={activeFilterCount === 0}
            showCreate={canCreate}
            onCreate={onCreateClick}
            createLabel="Create Group"
            createDisabled={!company}
            showHistory={canAuditViewModel}
            onHistory={onOpenHistory}
            auditViewModelLabel="Model History"
        />
    </FilterContainer>
);

export default React.memo(PayrollGroupFilters);
