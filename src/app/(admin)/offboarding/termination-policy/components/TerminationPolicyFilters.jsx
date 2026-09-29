'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';

const TerminationPolicyFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onOpenHistory,
}) => {
    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onClearAll={onResetFilters}
        >
            <Row className="align-items-end g-2">
                {/* Company Filter (Universal Searchable Dropdown) */}
                <Col xs={12} xl={4} lg={5} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="Select Company"
                    />
                </Col>
            </Row>

            {/* Action buttons automatically extracted by FilterContainer */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Policy"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(TerminationPolicyFilters);
