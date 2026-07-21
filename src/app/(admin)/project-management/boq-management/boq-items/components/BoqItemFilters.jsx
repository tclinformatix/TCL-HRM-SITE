import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const BoqItemFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    projectOptions = [],
    project = '',
    onProjectChange,
    boqHeaderOptions = [],
    boqHeader = '',
    onBoqHeaderChange,
    workTypeOptions = [],
    workType = '',
    onWorkTypeChange,
    workBreakdownOptions = [],
    workBreakdown = '',
    onWorkBreakdownChange,
    onClearFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick,
    onHistoryClick,
    utilsLoading = false,
}) => {
    const filterFieldMeta = [
        { key: 'project', label: 'Project', value: project, options: projectOptions, onChange: onProjectChange },
        { key: 'boqHeader', label: 'BOQ Header', value: boqHeader, options: boqHeaderOptions, onChange: onBoqHeaderChange },
        { key: 'workType', label: 'Work Type', value: workType, options: workTypeOptions, onChange: onWorkTypeChange },
        { key: 'workBreakdown', label: 'Work Breakdown', value: workBreakdown, options: workBreakdownOptions, onChange: onWorkBreakdownChange },
    ];

    const appliedFilters = useMemo(() => {
        return filterFieldMeta
            .filter(({ value }) => value !== '' && value !== null && value !== undefined)
            .map(({ key, label, value, options }) => ({
                key,
                label,
                value: options.find((o) => String(o.value) === String(value))?.label ?? value,
            }));
    }, [project, boqHeader, workType, workBreakdown, projectOptions, boqHeaderOptions, workTypeOptions, workBreakdownOptions]);

    const handleRemoveFilter = (key) => {
        const field = filterFieldMeta.find((f) => f.key === key);
        field?.onChange?.('');
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="align-items-stretch g-2">
                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Company" required
                        options={companyOptions} value={company}
                        onChange={e => onCompanyChange(e.target.value)}
                        placeholder="Select company…" showIcon={false}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Project" options={projectOptions} value={project}
                        onChange={e => onProjectChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading…' : 'All projects'}
                        showIcon={false} disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="BOQ Header" options={boqHeaderOptions} value={boqHeader}
                        onChange={e => onBoqHeaderChange(e.target.value)}
                        placeholder="All BOQ headers"
                        showIcon={false} disabled={!project}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Work Type" options={workTypeOptions} value={workType}
                        onChange={e => onWorkTypeChange(e.target.value)}
                        placeholder={project ? 'All work types' : 'Select a project first'}
                        showIcon={false} disabled={!project}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Work Breakdown" options={workBreakdownOptions} value={workBreakdown}
                        onChange={e => onWorkBreakdownChange(e.target.value)}
                        placeholder={workType ? 'All work breakdowns' : 'Select a work type first'}
                        showIcon={false} disabled={!workType}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Add BOQ Item"
                        createDisabled={!company || utilsLoading}
                        
                        showReset={true}
                        onReset={onClearFilters}
                        resetDisabled={activeFilterCount === 0}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onHistoryClick}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BoqItemFilters;
