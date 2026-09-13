"use client";

import React from "react";
import { Col, Row } from "react-bootstrap";
import CompanyFilter from "@/components/ui/CompanyFilter";
import FilterContainer from "@/components/ui/FilterContainer";
import FilterActionButtons from "@/components/ui/FilterActionButtons";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";

const ProjectSignatoryFilters = ({
    companyOptions = [],
    company = "",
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
    selectedProjectCode = "",
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, "");
    };

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={handleRemoveFilter}
        >
            <Row className="align-items-end g-2">
                <Col xs={12} md={3} style={{ minWidth: 0 }}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="company_name"
                    />
                </Col>

                {fields.map((field) => (
                    <Col xs={12} md={3} key={field.queryParamKey} style={{ minWidth: 0 }}>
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
                <Col xs={12} style={{ minWidth: 0 }}>
                    <FilterActionButtons
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Layer"
                        createDisabled={!selectedProjectCode || utilsLoading}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default ProjectSignatoryFilters;
