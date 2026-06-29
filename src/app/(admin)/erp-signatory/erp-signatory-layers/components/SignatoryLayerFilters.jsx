"use client";

import { Col, Row } from "react-bootstrap";
import AppButton from "@/components/ui/AppButton";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import FilterContainer from "@/components/ui/FilterContainer";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import ModelHistoryButton from "@/components/ui/ModelHistoryButton";

const SignatoryLayerFilters = ({
    companies = [],
    selectedCompanyId = "",
    onCompanyChange = () => {},
    engines = [],
    selectedEngineId = "",
    onEngineChange = () => {},
    canCreate = false,
    onCreateClick = () => {},
    selectedEngineName = "",
    canAuditViewModel = false,
    onAuditHistoryClick = () => {},
    resetFilters = () => {},
}) => {
    const activeFilterCount = selectedEngineId ? 1 : 0;

    return (
        <FilterContainer activeFilterCount={activeFilterCount}>
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Company"
                        options={companies}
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
                        label="Engine"
                        options={engines}
                        value={selectedEngineId}
                        onChange={(e) => onEngineChange(e.target.value)}
                        placeholder="Select Engine"
                        disabled={!selectedCompanyId}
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
                            disabled={!selectedEngineId}
                            title={
                                !selectedCompanyId ? "Select a Company first"
                                : !selectedEngineId ? "Select an Engine first"
                                : `Add a new layer to "${selectedEngineName}"`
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
                        <IconifyIcon icon="solar:restart-broken" className="" />
                        Reset All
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

export default SignatoryLayerFilters;
