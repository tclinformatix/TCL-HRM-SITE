import React from 'react';
import { Row, Col } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AnalyticsButton from '@/components/ui/AnalyticsButton';
import AppButton from '@/components/ui/AppButton';

const SALARY_TYPE_OPTIONS = [
    { value: 'BASE_SALARY', label: 'Base Salary' },
    { value: 'HOURLY', label: 'Hourly' },
];

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const SalaryStructureFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    fields = {},
    onFilterChange = () => {},
    onResetFilters = () => {},
    onRemoveFilter = () => {},
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onCompareClick = () => {},
    onOpenHistory = () => {},
    showSummary = false,
    onToggleSummary = () => {},
}) => {
    // Map fields array by queryParamKey for clean and fast field access
    const fieldMap = React.useMemo(() => {
        if (!Array.isArray(fields)) return {};
        const map = {};
        fields.forEach((f) => {
            if (f?.queryParamKey) {
                map[f.queryParamKey] = f;
            }
        });
        return map;
    }, [fields]);

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="g-2 align-items-stretch">
                {/* 1. Company Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* 2. Salary Grade Filter (Cascading based on company) */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Salary Grade"
                        options={fieldMap.salary_grade_id?.options || []}
                        value={fieldMap.salary_grade_id?.value || ''}
                        onChange={(e) => onFilterChange('salary_grade_id', e.target.value)}
                        fetchOptions={fieldMap.salary_grade_id?.fetchOptions}
                        hasMore={fieldMap.salary_grade_id?.hasMore}
                        nextUrl={fieldMap.salary_grade_id?.nextUrl}
                        placeholder="All Salary Grades"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 3. Salary Type Filter */}
                <Col xs={12} sm={6} md={4} lg={2} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Salary Type"
                        options={
                            fieldMap.salary_type?.options?.length
                                ? fieldMap.salary_type.options
                                : SALARY_TYPE_OPTIONS
                        }
                        value={fieldMap.salary_type?.value || ''}
                        onChange={(e) => onFilterChange('salary_type', e.target.value)}
                        fetchOptions={fieldMap.salary_type?.fetchOptions}
                        hasMore={fieldMap.salary_type?.hasMore}
                        nextUrl={fieldMap.salary_type?.nextUrl}
                        placeholder="All Salary Types"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 4. Active Status Filter */}
                <Col xs={12} sm={6} md={4} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={
                            fieldMap.is_active?.options?.length
                                ? fieldMap.is_active.options
                                : STATUS_OPTIONS
                        }
                        value={fieldMap.is_active?.value || ''}
                        onChange={(e) => onFilterChange('is_active', e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>
            </Row>

            {/* Filter Action Buttons strip auto-extracted by FilterContainer */}
            <FilterActionButtons
                preActions={
                    <AnalyticsButton
                        show={showSummary}
                        onClick={onToggleSummary}
                        disabled={!company}
                    />
                }
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Structure"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            >
                <AppButton
                    pill
                    variant="outline-primary"
                    size="sm"
                    icon="solar:scale-broken"
                    onClick={onCompareClick}
                    disabled={!company}
                    className="d-inline-flex align-items-center gap-1 shadow-sm text-nowrap"
                    style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
                    title="Compare salary structures side by side"
                >
                    Compare Structures
                </AppButton>
            </FilterActionButtons>
        </FilterContainer>
    );
};

export default React.memo(SalaryStructureFilters);

