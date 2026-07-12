import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const ProjectFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    locationOptions = [],
    location = '',
    onLocationChange,
    projectTypeOptions = [],
    projectType = '',
    onProjectTypeChange,
    managerOptions = [],
    manager = '',
    onManagerChange,
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProject,
    onOpenHistory,
    utilsLoading = false,
    managersLoading = false,
}) => {
    const filterFieldMeta = [
        {
 key: 'location',
label: 'Location',
value: location,
options: locationOptions,
onChange: onLocationChange 
},
        {
 key: 'projectType',
label: 'Project Type',
value: projectType,
options: projectTypeOptions,
onChange: onProjectTypeChange 
},
        {
 key: 'manager',
label: 'Manager',
value: manager,
options: managerOptions,
onChange: onManagerChange 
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
    }, [location, projectType, manager, locationOptions, projectTypeOptions, managerOptions]);

    const handleRemoveFilter = (key) => {
        const field = filterFieldMeta.find((f) => f.key === key);
        field?.onChange?.('');
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="align-items-end g-2">
                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Company"
                        required
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select company..."
                        showIcon={false}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Location"
                        options={locationOptions}
                        value={location}
                        onChange={(e) => onLocationChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading...' : 'All locations'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Project Type"
                        options={projectTypeOptions}
                        value={projectType}
                        onChange={(e) => onProjectTypeChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading...' : 'All types'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Manager"
                        options={managerOptions}
                        value={manager}
                        onChange={(e) => onManagerChange(e.target.value)}
                        placeholder={!location ? 'Select location first' : managersLoading ? 'Loading...' : 'All managers'}
                        showIcon={false}
                        disabled={!location || managersLoading}
                    />
                </Col>
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateProject}
                        createLabel="Create Project"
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

export default ProjectFilters;
