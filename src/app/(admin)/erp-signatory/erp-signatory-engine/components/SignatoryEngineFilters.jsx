"use client";

import React from "react";
import { Col, Row } from "react-bootstrap";
import CompanyFilter from "@/components/ui/CompanyFilter";
import FilterContainer from "@/components/ui/FilterContainer";
import FilterActionButtons from "@/components/ui/FilterActionButtons";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";

const SignatoryEngineFilters = ({
    companyOptions = [],
    company = "",
    onCompanyChange,
    fields = [],
    onFilterChange,
    onResetFilters,
    activeFilterCount = 0,
    appliedFilters = [],
    can,
    onCreateClick,
    onAuditHistoryClick,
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
            <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={3}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="company_name"
                    />
                </Col>
                {fields.map((field) => (
                    <Col xs={12} sm={6} md={3} key={field.queryParamKey}>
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
                        showCreate={can.create}
                        onCreate={onCreateClick}
                        createLabel="Create Engine"
                        createDisabled={!company}
                        showHistory={can.auditViewModel}
                        onHistory={onAuditHistoryClick}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SignatoryEngineFilters;
