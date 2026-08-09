"use client";

import { useMemo } from "react";
import { Col, Row } from "react-bootstrap";
import AppButton from "@/components/ui/AppButton";
import IconifyIcon from "@/components/wrappers/IconifyIcon";
import FilterContainer from "@/components/ui/FilterContainer";
import UniversalSearchableDropdown from "@/components/form/UniversalSearchableDropdown";
import FilterActionButtons from '@/components/ui/FilterActionButtons'
import CompanyFilter from '@/components/ui/CompanyFilter'

const SignatoryLayerFilters = ({
    companies = [],
    selectedCompanyId = "",
    onCompanyChange = () => {},
    engines = [],
    selectedEngineId = "",
    onEngineChange = () => {},
    can,
    onCreateClick = () => {},
    selectedEngineName = "",
    onAuditHistoryClick = () => {},
    resetFilters = () => {},
}) => {
    const activeFilterCount = selectedEngineId ? 1 : 0;

    const appliedFilters = useMemo(() => {
        if (!selectedEngineId) return [];
        return [
            {
                key: "engine",
                label: "Engine",
                value: engines.find((o) => String(o.value) === String(selectedEngineId))?.label ?? selectedEngineId,
            },
        ];
    }, [selectedEngineId, engines]);

    const handleRemoveFilter = (key) => {
        if (key === "engine") onEngineChange("");
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="g-2 align-items-stretch">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <CompanyFilter
                        options={companies}
                        value={selectedCompanyId}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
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
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={can.create}
                        onCreate={onCreateClick}
                        createLabel="Create Layer"
                        createDisabled={!selectedEngineId}
                        createProps={{
                            title: !selectedCompanyId ? "Select a Company first"
                                : !selectedEngineId ? "Select an Engine first"
                                : `Add a new layer to "${selectedEngineName}"`
                        }}
                        showReset={true}
                        onReset={resetFilters}
                        resetDisabled={!selectedCompanyId}
                        resetLabel="Reset All"
                        showHistory={can.auditViewModel}
                        onHistory={onAuditHistoryClick}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default SignatoryLayerFilters;
