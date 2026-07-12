'use client';

import { useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';

const WorkBreakdownFilters = ({
    filters = {},
    onFilterChange = () => {},
    onClearFilters = () => {},
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    workTypeOptions = [],
    canCreate = false,
    onCreateClick = () => {},
    canAuditViewModel = false,
    onOpenHistory = () => {},
    utilsLoading = false,
}) => {
    const activeFilterCount = useMemo(() => {
        return Object.entries(filters).filter(
            ([k, v]) => k !== 'company_id' && v !== '' && v !== null && v !== undefined
        ).length;
    }, [filters]);

    const filterFieldMeta = [
        {
 key: 'work_type_id',
label: 'Work Type',
options: workTypeOptions 
},
    ];

    const appliedFilters = useMemo(() => {
        return filterFieldMeta
            .filter(({ key }) => filters[key] !== '' && filters[key] !== null && filters[key] !== undefined)
            .map(({ key, label, options }) => ({
                key,
                label,
                value: options.find((o) => String(o.value) === String(filters[key]))?.label ?? filters[key],
            }));
    }, [filters, workTypeOptions]);

    const handleRemoveFilter = (key) => onFilterChange(key, '');

    return (
        <FilterContainer activeFilterCount={activeFilterCount} appliedFilters={appliedFilters} onRemoveFilter={handleRemoveFilter}>
            <Row className="g-2 align-items-stretch">
                {/* Company Dropdown */}
                <Col xs={12} sm={6} md={4} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        options={companyOptions}
                        value={company}
                        label="Company"
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        showIcon={false}
                        required
                        truncateLength={30}
                    />
                </Col>

                {/* Work Type Filter Dropdown */}
                <Col xs={12} sm={6} md={4} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        options={workTypeOptions}
                        value={filters.work_type_id || ''}
                        label="Work Type"
                        onChange={(e) => onFilterChange('work_type_id', e.target.value)}
                        placeholder="Select Work Type"
                        showIcon={false}
                        disabled={!company || utilsLoading}
                        truncateLength={30}
                    />
                </Col>
            </Row>

            {/* Action Buttons */}
            <Row className="mt-2">
                <Col xs={12}>
                    <FilterActionButtons
                        showCreate={canCreate}
                        onCreate={onCreateClick}
                        createLabel="Create Work Breakdown"
                        createDisabled={!company || utilsLoading}
                        
                        showReset={true}
                        onReset={onClearFilters}
                        resetDisabled={!company || utilsLoading}
                        
                        showHistory={canAuditViewModel}
                        onHistory={onOpenHistory}
                    />
                </Col>
            </Row>
        </FilterContainer>
    );
};

export default WorkBreakdownFilters;
