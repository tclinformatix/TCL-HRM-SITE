"use client";

import { useMemo } from "react";
import { Col, Row } from "react-bootstrap";
import AppButton from "@/components/ui/AppButton";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import FilterContainer from "@/components/ui/FilterContainer";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import ModelHistoryButton from "@/components/ui/ModelHistoryButton";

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
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Company"
                        options={companies}
                        value={companyFilter}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        showIcon={false}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Task Type"
                        options={contents}
                        value={contentFilter}
                        onChange={(e) => onContentChange(e.target.value)}
                        placeholder="All Content"
                        disabled={!companyFilter}
                        showIcon={false}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>
            </Row>
            <Row className="mt-2">
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    {can.create && (
                        <AppButton
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            onClick={onCreateClick}
                            className="d-inline-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                            Create Engine
                        </AppButton>
                    )}
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        onClick={clearFilters}
                        disabled={!contentFilter}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        <IconifyIcon icon="solar:restart-broken" />
                        Clear Filters
                    </AppButton>
                    <ModelHistoryButton
                        show={can.auditViewModel}
                        onClick={onAuditHistoryClick}
                        style={{ height: 38 }}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SignatoryEngineFilters;
