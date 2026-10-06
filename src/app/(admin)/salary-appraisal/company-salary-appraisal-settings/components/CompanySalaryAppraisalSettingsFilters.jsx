'use client';

import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';

const CompanySalaryAppraisalSettingsFilters = ({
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
                {/* Global Company Filter */}
                <Col xs={12} xl={4} lg={5} md={6}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                        placeholder="All Companies"
                    />
                </Col>
            </Row>

            {/* Action buttons (Reset, Create Setting, Model History) */}
            <FilterActionButtons
                showReset
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Setting"
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(CompanySalaryAppraisalSettingsFilters);
