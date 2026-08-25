import React from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import AppButton from '@/components/ui/AppButton';

const EmployeeFilters = ({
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
    can = {},
    onCreateClick,
    onOpenHistory,
    onExportClick,
    utilsLoading = false,
}) => {
    const handleRemoveFilter = (key) => {
        onFilterChange(key, '');
    };

    // Extract status and other dependent dropdown fields
    const depFields = fields.filter((f) => f.queryParamKey !== 'status');
    const statusField = fields.find((f) => f.queryParamKey === 'status');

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
                        labelKey="name"
                    />
                </Col>

                {depFields.map((field) => (
                    <Col xs={12} md={2} key={field.queryParamKey}>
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

                {statusField && (
                    <Col xs={12} md={2}>
                        <UniversalSearchableDropdown
                            label={statusField.label}
                            options={statusField.options}
                            fetchOptions={statusField.fetchOptions}
                            value={statusField.value}
                            onChange={(e) => onFilterChange(statusField.queryParamKey, e.target.value)}
                            placeholder={statusField.placeholder}
                            showIcon={false}
                            disabled={statusField.disabled}
                            valueKey="value"
                            labelKey="label"
                            hasMore={statusField.hasMore}
                            nextUrl={statusField.nextUrl}
                        />
                    </Col>
                )}
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Add Employee"
                        createDisabled={!company || utilsLoading}
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    >
                        {(can?.export || can?.excel_export || can?.excelExport) && (
                            <AppButton
                                variant="outline-primary"
                                onClick={onExportClick}
                                disabled={!company || utilsLoading}
                                icon="solar:download-minimalistic-broken"
                            >
                                Export Report
                            </AppButton>
                        )}
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default EmployeeFilters;
