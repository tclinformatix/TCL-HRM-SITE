'use client';

import {Badge} from 'react-bootstrap';
import { useState, useMemo } from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const SearchablePayrollRunDropdown = ({
    payrollRuns,
    selectedRuns,
    onSelect,
    onRemove,
    placeholder = "Search and select payroll runs...",
    baseRunId = null
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredRuns = useMemo(() => {
        if (!searchTerm) return payrollRuns;
        return payrollRuns.filter(run =>
            run.run_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.pay_period_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            run.status?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [payrollRuns, searchTerm]);

    // Filter out base run and already selected runs
    const availableRuns = useMemo(() => {
        return filteredRuns.filter(run =>
            run.id !== baseRunId &&
            !selectedRuns.includes(run.id.toString())
        );
    }, [filteredRuns, baseRunId, selectedRuns]);

    const handleSelect = (run) => {
        onSelect(run.id.toString());
        setIsOpen(false);
        setSearchTerm('');
    };

    const getStatusColor = (status) => {
        const statusColors = {
            'DRAFT': 'secondary',
            'PROCESSING': 'warning',
            'CALCULATED': 'info',
            'APPROVED': 'primary',
            'FINALIZED': 'success',
            'PAID': 'success',
            'CANCELLED': 'danger'
        };
        return statusColors[status] || 'secondary';
    };

    return (
        <div className="position-relative">
            <div
                className="form-control d-flex align-items-center justify-content-between"
                style={{ cursor: 'pointer', minHeight: '38px' }}
                onClick={() => setIsOpen(!isOpen)}
            >
                <span className="text-muted">
                    {placeholder}
                </span>
                <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-broken" : "solar:alt-arrow-down-broken"} />
            </div>

            {isOpen && (
                <div
                    className="dropdown-menu show w-100 shadow-lg"
                    style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 1050,
                        maxHeight: '300px',
                        overflow: 'auto'
                    }}
                >
                    <div className="p-2">
                        <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Search by run name, period, company, or status..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            autoFocus
                        />
                    </div>

                    {availableRuns.length === 0 ? (
                        <div className="dropdown-item-text text-muted text-center py-3">
                            {filteredRuns.length === 0 ? "No payroll runs found" : "No more runs available for comparison"}
                        </div>
                    ) : (
                        availableRuns.map(run => (
                            <button
                                key={run.id}
                                type="button"
                                className="dropdown-item d-flex align-items-center py-2"
                                onClick={() => handleSelect(run)}
                            >
                                <div className="me-2">
                                    <div className="avatar-xs bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center">
                                        <IconifyIcon icon="solar:calculator-broken" className="text-primary fs-12" />
                                    </div>
                                </div>
                                <div className="flex-grow-1">
                                    <div className="fw-medium">{run.run_name}</div>
                                    <small className="text-muted">
                                        {run.pay_period_name} • {run.company_name}
                                    </small>
                                </div>
                                <div className="d-flex flex-column align-items-end">
                                    <Badge bg={getStatusColor(run.status)} className="fs-10 mb-1">
                                        {run.status}
                                    </Badge>
                                    <small className="text-muted">
                                        {run.total_employees || 0} emp
                                    </small>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            )}

            {/* Selected Runs Display */}
            {selectedRuns.length > 0 && (
                <div className="mt-2">
                    <div className="d-flex flex-wrap gap-2">
                        {selectedRuns.map(runId => {
                            const run = payrollRuns.find(r => r.id.toString() === runId.toString());
                            return run ? (
                                <Badge
                                    key={runId}
                                    bg="secondary"
                                    className="d-flex align-items-center gap-1 px-2 py-1"
                                    style={{ fontSize: '0.75rem' }}
                                >
                                    <span>{run.run_name}</span>
                                    <button
                                        type="button"
                                        className="btn-close btn-close-white"
                                        style={{ fontSize: '0.6rem' }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onRemove(runId);
                                        }}
                                        aria-label="Remove payroll run"
                                    />
                                </Badge>
                            ) : null;
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SearchablePayrollRunDropdown;