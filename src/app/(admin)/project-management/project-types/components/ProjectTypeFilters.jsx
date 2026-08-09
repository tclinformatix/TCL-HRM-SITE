import React from 'react';
import { Col, Row } from 'react-bootstrap';
import CompanyFilter from '@/components/ui/CompanyFilter';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../utils/projectReportApi';

const ProjectTypeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    canCreate = false,
    canAuditViewModel = false,
    onCreateProjectType,
    onOpenHistory,
    utilsLoading = false,
    can = {},
    onBulkUpload,
    onBulkHistory,
    canExport = false,
    exportFilters = {},
}) => {
    return (
        <FilterContainer activeFilterCount={0}>
            <Row className="align-items-end g-2">
                <Col xs={12} md={4}>
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        valueKey="id"
                        labelKey="company_name"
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
                    >
                        <BulkActionsDropdown
                            can={can}
                            onUpload={onBulkUpload}
                            onHistory={onBulkHistory}
                            disabled={!company}
                        />
                        <ExportButtons
                            slug="project-types"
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

export default ProjectTypeFilters;
