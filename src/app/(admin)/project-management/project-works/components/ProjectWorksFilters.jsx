import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const ProjectWorksFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,

    projectOptions = [],
    project = '',
    onProjectChange,
    projectsLoading = false,

    parentWorkOptions = [],
    parentWork = '',
    onParentWorkChange,
    parentWorksLoading = false,

    statusOptions = [],
    status = '',
    onStatusChange,

    activeFilterCount = 0,
    onResetFilters,

    canCreate = false,
    onCreateWork,
    canAuditViewModel = false,
    onOpenHistory,
}) => {
    const filterFieldMeta = [
        {
 key: 'project',
label: 'Project',
value: project,
options: projectOptions,
onChange: onProjectChange 
},
        {
 key: 'parentWork',
label: 'Parent Work',
value: parentWork,
options: parentWorkOptions,
onChange: onParentWorkChange 
},
        {
 key: 'status',
label: 'Status',
value: status,
options: statusOptions,
onChange: onStatusChange 
},
    ];

    const appliedFilters = useMemo(() => {
        return filterFieldMeta
            .filter(({ value }) => value !== '' && value !== null && value !== undefined)
            .map(({ key, label, value, options }) => ({
                key,
                label,
                value: options.find((o) => String(o.value) === String(value))?.label ?? value,
            }));
    }, [project, parentWork, status, projectOptions, parentWorkOptions, statusOptions]);

    const handleRemoveFilter = (key) => {
        const field = filterFieldMeta.find((f) => f.key === key);
        field?.onChange?.('');
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="g-2 align-items-end">
                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Company"
                        required
                        options={companyOptions}
                        value={company}
                        onChange={e => onCompanyChange(e.target.value)}
                        placeholder="Select company…"
                        showIcon={false}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Project"
                        options={projectOptions}
                        value={project}
                        onChange={e => onProjectChange(e.target.value)}
                        placeholder={projectsLoading ? 'Loading…' : 'All projects'}
                        showIcon={false}
                        disabled={!company || projectsLoading}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Parent Work"
                        options={parentWorkOptions}
                        value={parentWork}
                        onChange={e => onParentWorkChange(e.target.value)}
                        placeholder={parentWorksLoading ? 'Loading…' : (project ? 'All parent works' : 'Select a project first')}
                        showIcon={false}
                        disabled={!project || parentWorksLoading}
                    />
                </Col>

                <Col xs={12} sm={6} md={3}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={status}
                        onChange={e => onStatusChange(e.target.value)}
                        placeholder="All statuses"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateWork}
                        createLabel="Add Work"
                        createDisabled={!company}
                        
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default ProjectWorksFilters;
