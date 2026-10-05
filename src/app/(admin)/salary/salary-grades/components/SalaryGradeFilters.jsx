import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import FilterContainer from '@/components/ui/FilterContainer';
import FilterActionButtons from '@/components/ui/FilterActionButtons';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const STATUS_OPTIONS = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' },
];

const SalaryGradeFilters = ({
    companyOptions = [],
    company = '',
    onCompanyChange = () => {},
    status = '',
    onStatusChange = () => {},
    minSalary = '',
    onMinSalaryChange = () => {},
    maxSalary = '',
    onMaxSalaryChange = () => {},
    onResetFilters = () => {},
    onRemoveFilter = () => {},
    activeFilterCount = 0,
    appliedFilters = [],
    canCreate = false,
    canAuditViewModel = false,
    onCreateClick = () => {},
    onOpenHistory = () => {},
}) => {
    // Local state for debounced inputs
    const [localMinSalary, setLocalMinSalary] = useState(minSalary || '');
    const [localMaxSalary, setLocalMaxSalary] = useState(maxSalary || '');

    // Keep ref to latest change callbacks to prevent stale closures in timeouts
    const onMinSalaryChangeRef = useRef(onMinSalaryChange);
    const onMaxSalaryChangeRef = useRef(onMaxSalaryChange);

    useEffect(() => {
        onMinSalaryChangeRef.current = onMinSalaryChange;
    }, [onMinSalaryChange]);

    useEffect(() => {
        onMaxSalaryChangeRef.current = onMaxSalaryChange;
    }, [onMaxSalaryChange]);

    // Synchronize local input state when incoming prop changes (e.g. on filter removal or URL reset)
    useEffect(() => {
        setLocalMinSalary(minSalary || '');
    }, [minSalary]);

    useEffect(() => {
        setLocalMaxSalary(maxSalary || '');
    }, [maxSalary]);

    // Debounce minSalary updates to parent
    useEffect(() => {
        const timer = setTimeout(() => {
            if (localMinSalary !== (minSalary || '')) {
                onMinSalaryChangeRef.current(localMinSalary);
            }
        }, 450);

        return () => clearTimeout(timer);
    }, [localMinSalary, minSalary]);

    // Debounce maxSalary updates to parent
    useEffect(() => {
        const timer = setTimeout(() => {
            if (localMaxSalary !== (maxSalary || '')) {
                onMaxSalaryChangeRef.current(localMaxSalary);
            }
        }, 450);

        return () => clearTimeout(timer);
    }, [localMaxSalary, maxSalary]);

    return (
        <FilterContainer
            activeFilterCount={activeFilterCount}
            appliedFilters={appliedFilters}
            onRemoveFilter={onRemoveFilter}
            onClearAll={onResetFilters}
        >
            <Row className="g-2 align-items-stretch">
                {/* 1. Company Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
                    <CompanyFilter
                        options={companyOptions}
                        value={company}
                        onChange={(e) => onCompanyChange(e.target.value)}
                        placeholder="Select Company"
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* 2. Status Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
                    <UniversalSearchableDropdown
                        className="h-100 w-100 d-flex flex-column"
                        label="Status"
                        options={STATUS_OPTIONS}
                        value={status}
                        onChange={(e) => onStatusChange(e.target.value)}
                        placeholder="All Statuses"
                        showIcon={false}
                        disabled={!company}
                    />
                </Col>

                {/* 3. Min Salary Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
                    <div className="h-100 w-100 d-flex flex-column">
                        <Form.Label>Min Salary</Form.Label>
                        <div className="position-relative d-flex align-items-center w-100">
                            <Form.Control
                                type="number"
                                placeholder="Min Amount..."
                                value={localMinSalary}
                                onChange={(e) => setLocalMinSalary(e.target.value)}
                                disabled={!company}
                                min="0"
                                step="any"
                                style={{ minHeight: '42px', paddingRight: localMinSalary ? '32px' : undefined }}
                            />
                            {localMinSalary && (
                                <button
                                    type="button"
                                    className="btn btn-link p-0 position-absolute text-muted text-decoration-none d-flex align-items-center justify-content-center"
                                    style={{
                                        right: '10px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        zIndex: 4,
                                        width: '20px',
                                        height: '20px',
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => {
                                        setLocalMinSalary('');
                                        onMinSalaryChange('');
                                    }}
                                    aria-label="Clear Min Salary"
                                >
                                    <IconifyIcon icon="solar:close-circle-bold-duotone" className="fs-16" />
                                </button>
                            )}
                        </div>
                    </div>
                </Col>

                {/* 4. Max Salary Filter */}
                <Col xs={12} sm={6} md={3} lg={3} className="d-flex">
                    <div className="h-100 w-100 d-flex flex-column">
                        <Form.Label>Max Salary</Form.Label>
                        <div className="position-relative d-flex align-items-center w-100">
                            <Form.Control
                                type="number"
                                placeholder="Max Amount..."
                                value={localMaxSalary}
                                onChange={(e) => setLocalMaxSalary(e.target.value)}
                                disabled={!company}
                                min="0"
                                step="any"
                                style={{ minHeight: '42px', paddingRight: localMaxSalary ? '32px' : undefined }}
                            />
                            {localMaxSalary && (
                                <button
                                    type="button"
                                    className="btn btn-link p-0 position-absolute text-muted text-decoration-none d-flex align-items-center justify-content-center"
                                    style={{
                                        right: '10px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        zIndex: 4,
                                        width: '20px',
                                        height: '20px',
                                        cursor: 'pointer',
                                    }}
                                    onClick={() => {
                                        setLocalMaxSalary('');
                                        onMaxSalaryChange('');
                                    }}
                                    aria-label="Clear Max Salary"
                                >
                                    <IconifyIcon icon="solar:close-circle-bold-duotone" className="fs-16" />
                                </button>
                            )}
                        </div>
                    </div>
                </Col>
            </Row>

            {/* Filter Action Buttons strip extracted automatically by FilterContainer */}
            <FilterActionButtons
                showReset={true}
                onReset={onResetFilters}
                resetDisabled={activeFilterCount === 0}
                showCreate={canCreate}
                onCreate={onCreateClick}
                createLabel="Create Salary Grade"
                createDisabled={!company}
                showHistory={canAuditViewModel}
                onHistory={onOpenHistory}
                auditViewModelLabel="Model History"
            />
        </FilterContainer>
    );
};

export default React.memo(SalaryGradeFilters);
