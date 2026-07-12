"use client";

import { useMemo } from "react";
import { Col, Row } from "react-bootstrap";
import AppButton from "@/components/ui/AppButton";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import FilterContainer from "@/components/ui/FilterContainer";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import ModelHistoryButton from "@/components/ui/ModelHistoryButton";

const ProjectSignatoryFilters = ({
    companies = [],
    selectedCompanyId = "",
    onCompanyChange = () => {},
    fetchProjects,
    selectedProjectCode = "",
    onProjectChange = () => {},
    can,
    onCreateClick = () => {},
    selectedProjectName = "",
    onAuditHistoryClick = () => {},
    resetFilters = () => {},
}) => {
    const activeFilterCount = selectedProjectCode ? 1 : 0;

    const companyOptions = useMemo(() => {
        return companies.map(c => ({
            value: String(c.id),
            label: c.company_name
        }));
    }, [companies]);

    const appliedFilters = useMemo(() => {
        if (!selectedProjectCode) return [];
        const label = selectedProjectName ? `${selectedProjectName} (${selectedProjectCode})` : selectedProjectCode;
        return [
            {
                key: "project",
                label: "Project",
                value: label,
            },
        ];
    }, [selectedProjectCode, selectedProjectName]);

    const handleRemoveFilter = (key) => {
        if (key === "project") onProjectChange("");
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Company"
                        options={companyOptions}
                        value={selectedCompanyId}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        showIcon={false}
                        required
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Project"
                        fetchOptions={fetchProjects}
                        value={selectedProjectCode}
                        onChange={(e, payload) => onProjectChange(e.target.value, payload)}
                        placeholder="Select Project"
                        disabled={!selectedCompanyId}
                        showIcon={false}
                        valueKey="project_code"
                        labelKey="{project_name} ({project_code})"
                        initialLabel={selectedProjectName ? `${selectedProjectName} (${selectedProjectCode})` : undefined}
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
                            disabled={!selectedProjectCode}
                            title={
                                !selectedCompanyId ? "Select a Company first"
                                : !selectedProjectCode ? "Select a Project first"
                                : `Add a new layer to "${selectedProjectName}"`
                            }
                            className="d-inline-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                            Create Layer
                        </AppButton>
                    )}
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        onClick={resetFilters}
                        disabled={!selectedCompanyId}
                        className="d-inline-flex align-items-center gap-1"
                    >
                        <IconifyIcon icon="solar:restart-broken" />
                        Reset All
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

export default ProjectSignatoryFilters;
