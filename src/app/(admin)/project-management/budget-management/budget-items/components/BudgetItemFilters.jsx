import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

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
                    <UniversalSearchableDropdown
                        label="Company" required
                        options={companyOptions} value={company}
                        onChange={e => onCompanyChange(e.target.value)}
                        placeholder="Select company…" showIcon={false}
                        className="h-100 w-100 d-flex flex-column"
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
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    {canCreate && (
                        <AppButton
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onCreateClick}
                            disabled={!company || itemLoading}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Budget Item
                        </AppButton>
                    )}

                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                        onClick={onClearFilters}
                        disabled={activeFilterCount === 0}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
                    </AppButton>

                    <ModelHistoryButton
                        show={canAuditViewModel}
                        onClick={onHistoryClick}
                        style={{ height: 38 }}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BudgetItemFilters;
