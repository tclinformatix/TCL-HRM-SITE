import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../../utils/projectReportApi';

const BudgetItemFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    projectOptions = [],
    project = '',
    onProjectChange,
    boqHeaderOptions = [],
    boqHeader = '',
    onBoqHeaderChange,
    boqItemOptions = [],
    boqItem = '',
    onBoqItemChange,
    budgetHeaderOptions = [],
    budgetHeader = '',
    onBudgetHeaderChange,
    versionOptions = [],
    version = '',
    onVersionChange,
    onClearFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onHistoryClick,
    utilsLoading = false,
    itemLoading = false,
    can = {},
    onBulkUpload,
    onBulkHistory,
    canExport = false,
    exportFilters = {},
}) => {
    const filterFieldMeta = [
        { key: 'project', label: 'Project', value: project, options: projectOptions, onChange: onProjectChange },
        { key: 'boqHeader', label: 'BOQ Header', value: boqHeader, options: boqHeaderOptions, onChange: onBoqHeaderChange },
        { key: 'boqItem', label: 'BOQ Item', value: boqItem, options: boqItemOptions, onChange: onBoqItemChange },
        { key: 'budgetHeader', label: 'Budget Header', value: budgetHeader, options: budgetHeaderOptions, onChange: onBudgetHeaderChange },
        { key: 'version', label: 'Version', value: version, options: versionOptions, onChange: onVersionChange },
    ];

    const appliedFilters = useMemo(() => {
        return filterFieldMeta
            .filter(({ value }) => value !== '' && value !== null && value !== undefined)
            .map(({ key, label, value, options }) => ({
                key,
                label,
                value: options.find((o) => String(o.value) === String(value))?.label ?? value,
            }));
    }, [project, boqHeader, boqItem, budgetHeader, version, projectOptions, boqHeaderOptions, boqItemOptions, budgetHeaderOptions, versionOptions]);

    const handleRemoveFilter = (key) => {
        const field = filterFieldMeta.find((f) => f.key === key);
        field?.onChange?.('');
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="align-items-stretch g-2">
                <Col xs={12} sm={6} md={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={e => onCompanyChange(e.target.value)}
                        placeholder="Select company…"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Project" options={projectOptions} value={project}
                        onChange={e => onProjectChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                        showIcon={false} disabled={!company || utilsLoading}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="BOQ Header" options={boqHeaderOptions} value={boqHeader}
                        onChange={e => onBoqHeaderChange(e.target.value)}
                        placeholder="All BOQ headers"
                        showIcon={false} disabled={!project}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="BOQ Item" options={boqItemOptions} value={boqItem}
                        onChange={e => onBoqItemChange(e.target.value)}
                        placeholder="All BOQ items"
                        showIcon={false} disabled={!boqHeader}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Budget Header" options={budgetHeaderOptions} value={budgetHeader}
                        onChange={e => onBudgetHeaderChange(e.target.value)}
                        placeholder="All budget headers"
                        showIcon={false} disabled={!boqItem}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>

                <Col xs={12} sm={6} md={3} className="d-flex">
                    <UniversalSearchableDropdown
                        label="Version" options={versionOptions} value={version}
                        onChange={e => onVersionChange(e.target.value)}
                        placeholder="All versions"
                        showIcon={false} disabled={!budgetHeader || versionOptions.length === 0}
                        className="h-100 w-100 d-flex flex-column"
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Add Budget Item"
                        createDisabled={!company || itemLoading}
                        
                        showReset={true}
                        onReset={onClearFilters}
                        resetDisabled={activeFilterCount === 0}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onHistoryClick}
                    >
                        <BulkActionsDropdown
                            can={can}
                            onUpload={onBulkUpload}
                            onHistory={onBulkHistory}
                            disabled={!company || !budgetHeader}
                        />
                        <ExportButtons
                            slug="budget-items"
                            companyId={company}
                            reportApi={projectReportApi}
                            filters={exportFilters}
                            canExport={canExport}
                            disabled={!company}
                        />
                    </FilterActionButtons>
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BudgetItemFilters;
