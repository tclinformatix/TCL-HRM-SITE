import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import BulkActionsDropdown from '@/components/bulk/BulkActionsDropdown';
import ExportButtons from '@/components/ui/ExportButtons';
import { projectReportApi } from '../../utils/projectReportApi';

const BoqFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange,
    projectOptions = [],
    project = '',
    onProjectChange,
    statusOptions = [],
    status = '',
    onStatusChange,
    onResetFilters,
    activeFilterCount = 0,
    canCreate = false,
    canAuditViewModel = false,
    onCreateBoqHeader,
    onOpenHistory,
    utilsLoading = false,
    can = {},
    onBulkUpload,
    onBulkHistory,
    canExport = false,
    exportFilters = {},
}) => {
    const filterFieldMeta = [
        { key: 'project', label: 'Project', value: project, options: projectOptions, onChange: onProjectChange },
        { key: 'status', label: 'Status', value: status, options: statusOptions, onChange: onStatusChange },
    ];

    const appliedFilters = useMemo(() => {
        return filterFieldMeta
            .filter(({ value }) => value !== '' && value !== null && value !== undefined)
            .map(({ key, label, value, options }) => ({
                key,
                label,
                value: options.find((o) => String(o.value) === String(value))?.label ?? value,
            }));
    }, [project, status, projectOptions, statusOptions]);

    const handleRemoveFilter = (key) => {
        const field = filterFieldMeta.find((f) => f.key === key);
        field?.onChange?.('');
    };

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="align-items-end g-2">
                <Col xs={12} md={4} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select company..."
                    />
                </Col>

                <Col xs={12} md={4}>
                    <UniversalSearchableDropdown
                        label="Project"
                        options={projectOptions}
                        value={project}
                        onChange={(e) => onProjectChange(e.target.value)}
                        placeholder={utilsLoading ? 'Loading...' : 'All projects'}
                        showIcon={false}
                        disabled={!company || utilsLoading}
                    />
                </Col>

                <Col xs={12} md={4}>
                    <UniversalSearchableDropdown
                        label="Status"
                        options={statusOptions}
                        value={status}
                        onChange={(e) => onStatusChange(e.target.value)}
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
                        onCreate={onCreateBoqHeader}
                        createLabel="Create BOQ Header"
                        createDisabled={!company}
                        
                        showReset={true}
                        onReset={onResetFilters}
                        resetDisabled={activeFilterCount === 0}
                        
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
                            slug="boq-headers"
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

export default BoqFilters;
