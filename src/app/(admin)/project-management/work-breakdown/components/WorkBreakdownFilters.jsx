'use client';

import React from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../utils/projectReportApi';

const WorkBreakdownFilters = ({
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
    utilsLoading = false,
    can = {},
    onBulkUpload,
    onBulkHistory,
    canExport = false,
    exportFilters = {},
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} md={3}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="company_name"
                    />
                </Col>

                {fields.map((field) => (
                    <Col xs={12} md={3} key={field.queryParamKey}>
                        <UniversalSearchableDropdown
                            label={field.label}
                            options={field.options}
                            fetchOptions={field.fetchOptions}
                            value={field.value}
                            onChange={(e) => onFilterChange(field.queryParamKey, e.target.value)}
                            placeholder={field.placeholder}
                            showIcon={false}
                            disabled={field.disabled}
                            valueKey="value"
                            labelKey="label"
                            hasMore={field.hasMore}
                            nextUrl={field.nextUrl}
                        />
                    </Col>
                ))}
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Work Breakdown"
                        createDisabled={!company || utilsLoading}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    >
                        <BulkActionsDropdown
                            can={can}
                            onUpload={onBulkUpload}
                            onHistory={onBulkHistory}
                            disabled={!company}
                        />
                        <ExportButtons
                            slug="work-breakdowns"
                            companyId={company}
                            reportApi={projectReportApi}
                            filters={exportFilters}
                            canExport={canExport}
                            disabled={!company}
                        />
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default WorkBreakdownFilters;
