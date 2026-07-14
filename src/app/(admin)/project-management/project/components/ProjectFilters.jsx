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
    selectedLocationName = '',
    onLocationChange,
    
    projectTypeOptions = [],
    projectType = '',
    selectedProjectTypeName = '',
    onProjectTypeChange,
    
    managerOptions = [],
    manager = '',
    selectedManagerName = '',
    onManagerChange,
    
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProject,
    onOpenHistory,
    utilsLoading = false,
}) => {
    const appliedFilters = useMemo(() => {
        const filters = [];
        if (location && selectedLocationName) {
            filters.push({
 key: 'location_id',
label: 'Location',
value: selectedLocationName 
});
        }
        if (projectType && selectedProjectTypeName) {
            filters.push({
 key: 'project_type',
label: 'Project Type',
value: selectedProjectTypeName 
});
        }
        if (manager && selectedManagerName) {
            filters.push({
 key: 'manager_id',
label: 'Manager',
value: selectedManagerName 
});
        }
        return filters;
    }, [location, selectedLocationName, projectType, selectedProjectTypeName, manager, selectedManagerName]);

    const handleRemoveFilter = (key) => {
        if (key === 'location_id') onLocationChange('', null);
        if (key === 'project_type') onProjectTypeChange('', null);
        if (key === 'manager_id') onManagerChange('', null);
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
                        options={locationOptions}
                        value={location}
                        onChange={(e, payload) => onLocationChange(e.target.value, payload)}
                        placeholder={utilsLoading ? 'Loading...' : 'All locations'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                        valueKey="id"
                        labelKey="location_name"
                        initialLabel={selectedLocationName || undefined}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Project Type"
                        options={projectTypeOptions}
                        value={projectType}
                        onChange={(e, payload) => onProjectTypeChange(e.target.value, payload)}
                        placeholder={utilsLoading ? 'Loading...' : 'All types'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                        valueKey="id"
                        labelKey="type_name"
                        initialLabel={selectedProjectTypeName || undefined}
                    />
                </Col>

                <Col xs={12} md={3}>
                    <UniversalSearchableDropdown
                        label="Manager"
                        options={managerOptions}
                        value={manager}
                        onChange={(e, payload) => onManagerChange(e.target.value, payload)}
                        placeholder={!location ? 'Select location first' : utilsLoading ? 'Loading...' : 'All managers'}
                        showIcon={false}
                        disabled={!location || utilsLoading}
                        valueKey="employee_id"
                        labelKey="{employee_full_name} ({employee_id})"
                        initialLabel={selectedManagerName || undefined}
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
