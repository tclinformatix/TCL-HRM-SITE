import React from 'react';
import { Col, Row } from 'react-bootstrap';
import SearchableFilterDropdown from '@/components/form/SearchableFilterDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import AppButton from '@/components/ui/AppButton';
import { guideAnchor } from '@/guidance/anchor';

// Literal strings so the guide anchor check can find them in the source.
const FILTER_ANCHORS = {
    location_id: 'employee.filter.location',
    department_id: 'employee.filter.department',
    designation_id: 'employee.filter.designation',
    status: 'employee.filter.status',
};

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
    onBulkUpload,
    onBulkHistory,
    onExportClick,
    utilsLoading = false,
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
            <Row className="row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-2 align-items-end">
                <Col {...guideAnchor('employee.filter.company')}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {fields.map((field) => {
                    const isStatic = field.apiKey === 'static' || field.queryParamKey === 'status';

                    return (
                        <Col key={field.queryParamKey} {...guideAnchor(FILTER_ANCHORS[field.queryParamKey])}>
                            <SearchableFilterDropdown
                                label={field.label}
                                options={field.options}
                                value={field.value}
                                queryParamKey={field.queryParamKey}
                                onFilterChange={onFilterChange}
                                placeholder={field.placeholder}
                                disabled={field.disabled}
                                isStatic={isStatic}
                                fetchOptions={isStatic ? null : field.fetchOptions}
                                hasMore={field.hasMore}
                                nextUrl={field.nextUrl}
                                emptyText={`No ${field.label.toLowerCase()} found`}
                            />
                        </Col>
                    );
                })}
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        guideId="employee.filters"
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
                        <BulkActionsDropdown
                            can={can}
                            onUpload={onBulkUpload}
                            onHistory={onBulkHistory}
                            disabled={!company || utilsLoading}
                        />
                        {(can?.export || can?.excel_export || can?.excelExport) && (
                            <AppButton
                                variant="outline-primary"
                                onClick={onExportClick}
                                {...guideAnchor('employee.export-button')}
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
