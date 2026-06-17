"use client";

import { Col, Row } from "react-bootstrap";
import AppButton from "@/components/AppButton";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import FilterContainer from "@/components/FilterContainer";
import UniversalSearchableDropdown from "@/components/UniversalSearchableDropdown";
import ModelHistoryButton from "@/components/ModelHistoryButton";

const SignatoryEngineFilters = ({
    companies = [],
    companyFilter = "",
    onCompanyChange = () => {},
    contents = [],
    contentFilter = "",
    onContentChange = () => {},
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onAuditHistoryClick = () => {},
    clearFilters = () => {},
}) => {
    const activeFilterCount = contentFilter ? 1 : 0;

    return (
        <FilterContainer activeFilterCount={activeFilterCount}>
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Company"
                        options={companies}
                        value={companyFilter}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        labelKey="company_name"
                        valueKey="id"
                        showIcon={false}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Content Type"
                        options={contents}
                        value={contentFilter}
                        onChange={(e) => onContentChange(e.target.value)}
                        placeholder="All Content"
                        labelKey="model_name"
                        valueKey="id"
                        disabled={!companyFilter}
                        showIcon={false}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>
            </Row>
            <Row className="mt-2">
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    {canCreate && (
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
                        <IconifyIcon icon="solar:restart-broken" className="" />
                        Clear Filters
                    </AppButton>
                    <ModelHistoryButton
                        show={canAuditViewModel}
                        onClick={onAuditHistoryClick}
                        style={{ height: 38 }}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SignatoryEngineFilters;
