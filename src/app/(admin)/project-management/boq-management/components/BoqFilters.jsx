import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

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
                <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
                    <AppButton
                        variant="outline-secondary"
                        size="sm"
                        style={{ height: 38 }}
                        className="d-inline-flex align-items-center gap-1 text-nowrap"
                        onClick={onResetFilters}
                        disabled={activeFilterCount === 0}
                    >
                        <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
                    </AppButton>

                    {canCreate && (
                        <AppButton
                            variant="primary"
                            size="sm"
                            style={{ height: 38 }}
                            className="d-inline-flex align-items-center gap-1 text-nowrap"
                            onClick={onCreateBoqHeader}
                            disabled={!company}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Create BOQ Header
                        </AppButton>
                    )}

                    <ModelHistoryButton
                        show={canAuditViewModel}
                        onClick={onOpenHistory}
                        style={{ height: 38 }}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default BoqFilters;
