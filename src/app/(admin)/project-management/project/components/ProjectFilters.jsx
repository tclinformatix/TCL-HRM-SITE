import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import useOpt from '@/hooks/useOpt';
import { buildAppliedFilters } from '@/utils/filter';


const ProjectFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    
    locationOptions = [],
    fetchLocations,
    location = '',
    onLocationChange,
    
    projectTypeOptions = [],
    fetchProjectTypes,
    projectType = '',
    onProjectTypeChange,
    
    managerOptions = [],
    fetchManagers,
    manager = '',
    onManagerChange,
    
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProject,
    onOpenHistory,
}) => {
    const locationOpts = useOpt(locationOptions, 'id', 'location_name')
    const projectTypeOpts = useOpt(projectTypeOptions, 'id', 'type_name')
    const managerOpts = useOpt(managerOptions, 'employee_id', (e) => e.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e.employee_id)

    const appliedFilters = useMemo(() => {
        return buildAppliedFilters([
            {
                key: 'location_id',
                label: 'Location',
                value: location,
                options: locationOpts,
            },
            {
                key: 'project_type',
                label: 'Project Type',
                value: projectType,
                options: projectTypeOpts,
            },
            {
                key: 'manager_id',
                label: 'Manager',
                value: manager,
                options: managerOpts,
                fallback: manager,
            },
        ]);
    }, [locationOpts, location, projectTypeOpts, projectType, managerOpts, manager]);

    const handleRemoveFilter = (key) => {
        if (key === 'location_id') onLocationChange('');
        if (key === 'project_type') onProjectTypeChange('');
        if (key === 'manager_id') onManagerChange('');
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
                        isClearable={false}
                        valueKey="id"
                        labelKey="company_name"
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Location"
                        options={locationOpts}
                        fetchOptions={fetchLocations}
                        value={location}
                        onChange={(e) => onLocationChange(e.target.value)}
                        placeholder="All locations"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Project Type"
                        options={projectTypeOpts}
                        fetchOptions={fetchProjectTypes}
                        value={projectType}
                        onChange={(e) => onProjectTypeChange(e.target.value)}
                        placeholder="All types"
                        showIcon={false}
                        disabled={!company}
                        valueKey="value"
                        labelKey="label"
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Manager"
                        options={managerOpts}
                        fetchOptions={fetchManagers}
                        value={manager}
                        onChange={(e) => onManagerChange(e.target.value)}
                        placeholder={!location ? 'Select location first' : 'All managers'}
                        showIcon={false}
                        disabled={!location}
                        valueKey="value"
                        labelKey="label"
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
