import React from 'react';
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const ProjectTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProjectType,
    onOpenHistory,
    utilsLoading = false,
}) => {
    return (
        <FilterContainer activeFilterCount={0}>
            <Row className="align-items-end g-2">
                <Col xs={12} md={4}>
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
            </Row>

            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateProjectType}
                        createLabel="Create Project Type"
                        createDisabled={!company || utilsLoading}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default ProjectTypeFilters;
