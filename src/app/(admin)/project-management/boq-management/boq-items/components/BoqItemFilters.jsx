import React, { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';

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
    }, [project, boqHeader, workBreakdown, projectOptions, boqHeaderOptions, workBreakdownOptions]);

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
                        label="Work Breakdown" options={workBreakdownOptions} value={workBreakdown}
                        onChange={e => onWorkBreakdownChange(e.target.value)}
                        placeholder="All work breakdowns"
                        showIcon={false} disabled={!company}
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
                            disabled={!company || utilsLoading}
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add BOQ Item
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

export default BoqItemFilters;
