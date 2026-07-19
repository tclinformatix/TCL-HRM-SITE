"use client";

import { useMemo } from "react";
import { Col, Row } from "react-bootstrap";
import CompanyFilter from "@/components/ui/CompanyFilter";
import FilterContainer from "@/components/ui/FilterContainer";
import FilterActionButtons from "@/components/ui/FilterActionButtons";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";

const SignatoryEngineFilters = ({
    companies = [],
    companyFilter = "",
    onCompanyChange = () => {},
    contents = [],
    contentFilter = "",
    onContentChange = () => {},
    can,
    onCreateClick = () => {},
    onAuditHistoryClick = () => {},
    clearFilters = () => {},
}) => {
    const activeFilterCount = contentFilter ? 1 : 0;

    const appliedFilters = useMemo(() => {
        if (!contentFilter) return [];
        return [
            {
                key: "content",
                label: "Task Type",
                value: contents.find((o) => String(o.value) === String(contentFilter))?.label ?? contentFilter,
            },
        ];
    }, [contentFilter, contents]);

    const handleRemoveFilter = (key) => {
        if (key === "content") onContentChange("");
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={3}>
                    <CompanyFilter
                        options={companies}
                        value={companyFilter}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Task Type"
                        options={contents}
                        value={contentFilter}
                        onChange={(e) => onContentChange(e.target.value)}
                        placeholder="All Content"
                        disabled={!companyFilter}
                        showIcon={false}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>
            </Row>
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showReset={true}
                        onReset={clearFilters}
                        resetDisabled={!contentFilter}
                        showCreate={can.create}
                        onCreate={onCreateClick}
                        createLabel="Create Engine"
                        createDisabled={!companyFilter}
                        showHistory={can.auditViewModel}
                        onHistory={onAuditHistoryClick}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SignatoryEngineFilters;
