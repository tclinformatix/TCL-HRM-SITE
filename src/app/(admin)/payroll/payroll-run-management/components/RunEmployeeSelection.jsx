'use client';

import React from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

/**
 * The included / excluded employee picker shared by Create Run and Simulate. Everything it
 * shows and does comes from `useRunEmployeeSelection`, passed in as `sel`.
 */

// Header styling helper
const tableHeaderStyle = {
    whiteSpace: 'nowrap',
    fontWeight: 600,
    fontSize: '0.78rem',
    letterSpacing: '0.05em',
    color: '#8a929d',
    backgroundColor: 'var(--bs-light)',
    paddingTop: '0.5rem',
    paddingBottom: '0.5rem',
    position: 'sticky',
    top: 0,
    zIndex: 1,
};

const renderLocationFilter = (options, value, onChange) => (
    <div style={{ width: '240px' }}>
        <UniversalSearchableDropdown
            isMulti
            options={options}
            value={value}
            onChange={(e) => onChange((e.target.value || []).map(String))}
            placeholder="All Locations"
            valueKey="value"
            labelKey="label"
            size="sm"
            truncateLength={18}
        />
    </div>
);

/** One-line count of who is in and out, with the button that opens the picker. */
export const RunEmployeeSelectionSummary = ({ sel, onOpen }) => (
        <div className="border border-secondary-subtle rounded p-3 bg-body-secondary bg-opacity-25 mt-1">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex align-items-center gap-3">
                    <div 
                        className="avatar-sm flex-shrink-0 d-flex align-items-center justify-content-center bg-primary-subtle text-primary rounded-circle"
                        style={{ width: '40px', height: '40px' }}
                    >
                        <IconifyIcon icon="solar:users-group-two-rounded-broken" className="fs-20" />
                    </div>
                    <div>
                        <div className="fw-semibold fs-14 text-body">
                            Employee Selection & Exclusions
                        </div>
                        <div className="fs-12 text-muted mt-0.5">
                            {!sel.isReady ? (
                                <span>Select location(s) and pay period to review employee list.</span>
                            ) : sel.verifyLoading ? (
                                <span className="d-inline-flex align-items-center gap-1.5">
                                    <Spinner animation="border" size="sm" style={{ width: '12px', height: '12px' }} />
                                    Verifying and loading employees...
                                </span>
                            ) : (
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-0.5 fs-11">
                                        {sel.allIncludedEmployees.length} Included
                                    </span>
                                    <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-0.5 fs-11">
                                        {sel.visibleExcludedCount} Excluded
                                    </span>
                                    {sel.manuallyIncludedCount > 0 && (
                                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-0.5 fs-11">
                                            {sel.manuallyIncludedCount} Manually Added
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <AppButton
                    type="button"
                    variant="outline-primary"
                    size="sm"
                    icon="solar:users-group-rounded-broken"
                    onClick={onOpen}
                    disabled={!sel.isReady || sel.verifyLoading}
                >
                    Include / Exclude Employees
                </AppButton>
            </div>
        </div>
);

/** The two side-by-side tables, with drag-and-drop between them. */
export const RunEmployeeSelectionTables = ({ sel }) => (
    <>
        <style>{`
            .create-run-modal-body {
                min-height: 450px !important;
            }
            .sticky-action-header {
                position: sticky !important;
                right: 0 !important;
                top: 0 !important;
                background-color: var(--bs-light, #f8fafc) !important;
                z-index: 12 !important;
                box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15) !important;
                border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
                width: 100px !important;
                min-width: 100px !important;
                max-width: 100px !important;
                white-space: nowrap !important;
            }
            .sticky-action-col {
                position: sticky !important;
                right: 0 !important;
                background-color: var(--bs-light-bg-subtle, var(--bs-tertiary-bg, #f8fafc)) !important;
                z-index: 10 !important;
                box-shadow: -4px 0 8px -4px rgba(0,0,0,0.15) !important;
                border-left: 1px solid var(--bs-border-color, #e2e8f0) !important;
                width: 100px !important;
                min-width: 100px !important;
                max-width: 100px !important;
            }
            .table-hover tbody tr:hover .sticky-action-col {
                background-color: var(--bs-tertiary-bg, #e9ecef) !important;
            }
            .employee-table th, .employee-table td {
                white-space: normal !important;
                word-break: break-word !important;
            }
        `}</style>

        {/* Side-by-side Tables for Included & Excluded Employees */}
        <Row className="g-3">
            {/* Included Employees Table */}
            <Col lg={6}>
                <div className="d-flex flex-column h-100">
                    <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
                        <h6 className="fw-bold mb-0 text-body">
                            Included Employees ({sel.filteredIncludedEmployees.length})
                        </h6>
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <AppButton
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                icon="solar:close-circle-broken"
                                onClick={sel.excludeAllShown}
                                disabled={sel.filteredIncludedEmployees.length === 0}
                                title="Move every employee shown here to Excluded"
                            >
                                Exclude All
                            </AppButton>
                            {renderLocationFilter(sel.locationFilterOptions, sel.includedLocationFilter, sel.setIncludedLocationFilter)}
                            <div className="position-relative" style={{ width: '220px' }}>
                                <Form.Control
                                    type="text"
                                    placeholder="Search Included..."
                                    value={sel.employeeSearchTerm}
                                    onChange={(e) => sel.setEmployeeSearchTerm(e.target.value)}
                                    size="sm"
                                    style={{ paddingRight: '24px' }}
                                />
                                {sel.employeeSearchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => sel.setEmployeeSearchTerm('')}
                                        className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent text-muted px-2 py-0"
                                        style={{ zIndex: 5 }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-12" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div 
                        ref={sel.includedScrollRef}
                        className={`border rounded p-1 flex-grow-1 ${sel.isDragOverIncluded ? 'bg-body-tertiary border-primary' : 'bg-body-tertiary bg-opacity-25'}`} 
                        style={{ 
                            height: '500px', 
                            overflowY: 'auto',
                            borderStyle: sel.isDragOverIncluded ? 'dashed' : 'solid',
                            borderWidth: '2px',
                            transition: 'all 0.2s ease-in-out'
                        }}
                        {...sel.includedDropZone}
                    >
                        {sel.verifyLoading && sel.filteredIncludedEmployees.length === 0 ? (
                            <div className="d-flex flex-column align-items-center justify-content-center h-100 py-4">
                                <Spinner animation="border" variant="primary" size="sm" className="mb-2" />
                                <span className="text-muted fs-12">Verifying employees...</span>
                            </div>
                        ) : sel.filteredIncludedEmployees.length > 0 ? (
                            <div className="table-responsive">
                                <table className="table align-middle table-hover mb-0 employee-table" style={{ fontSize: '0.825rem' }}>
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            <th style={tableHeaderStyle}>Employee</th>
                                            <th style={tableHeaderStyle}>Role & Department</th>
                                            <th style={tableHeaderStyle}>Payroll Location</th>
                                            <th className="sticky-action-header" style={{ ...tableHeaderStyle, width: '100px', textAlign: 'center' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sel.filteredIncludedEmployees.map((emp) => (
                                            <tr 
                                                key={emp.employee_id}
                                                draggable={true}
                                                onDragStart={(e) => sel.onDragStartFromIncluded(e, emp)}
                                                style={{
                                                    cursor: 'grab',
                                                    backgroundColor: emp.isManuallyIncluded ? 'rgba(var(--bs-primary-rgb), 0.04)' : 'transparent',
                                                }}
                                            >
                                                <td className="py-2">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon 
                                                            icon="solar:menu-dots-bold" 
                                                            className="text-muted me-2" 
                                                            style={{ cursor: 'grab', fontSize: '14px' }} 
                                                        />
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-semibold text-body fs-13">{emp.employee_full_name}</span>
                                                            <span className="text-muted fs-11 font-monospace">{emp.employee_id}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-2">
                                                    <div className="d-flex flex-column">
                                                        <span className="text-body fs-13">{emp.designation || '—'}</span>
                                                        <span className="text-muted fs-11">{emp.department || '—'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-2">
                                                    <span className="fs-13">{emp.working_location || '—'}</span>
                                                </td>
                                                <td className="py-2 text-center sticky-action-col">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-soft-danger p-0 d-inline-flex align-items-center justify-content-center border-0"
                                                        style={{ width: '26px', height: '26px', borderRadius: '4px' }}
                                                        onClick={() => sel.excludeEmployee(emp)}
                                                        title="Exclude Employee"
                                                    >
                                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted py-4">
                                <IconifyIcon icon="solar:inbox-broken" className="fs-32 mb-1" />
                                <span className="fs-12">{sel.employeeSearchTerm || sel.includedLocationFilter.length > 0 ? 'No matching employees found.' : 'No included employees.'}</span>
                            </div>
                        )}
                    </div>
                </div>
            </Col>

            {/* Excluded Employees Table */}
            <Col lg={6}>
                <div className="d-flex flex-column h-100">
                    <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mb-2">
                        <h6 className="fw-bold mb-0 text-body">
                            Excluded Employees ({sel.visibleExcludedCount})
                        </h6>
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <AppButton
                                type="button"
                                size="sm"
                                variant="outline-success"
                                icon="solar:add-circle-broken"
                                onClick={sel.includeAllShown}
                                disabled={sel.visibleExcludedEmployees.length === 0}
                                title="Move every employee shown here to Included (loaded rows only — use Load More for the rest)"
                            >
                                Include All
                            </AppButton>
                            {renderLocationFilter(sel.locationFilterOptions, sel.excludedLocationFilter, sel.setExcludedLocationFilter)}
                            <div className="position-relative" style={{ width: '220px' }}>
                                <Form.Control
                                    type="text"
                                    placeholder="Search Excluded..."
                                    value={sel.excludedSearch}
                                    onChange={(e) => sel.setExcludedSearch(e.target.value)}
                                    size="sm"
                                    style={{ paddingRight: '24px' }}
                                />
                                {sel.excludedSearch && (
                                    <button
                                        type="button"
                                        onClick={() => sel.setExcludedSearch('')}
                                        className="position-absolute end-0 top-50 translate-middle-y border-0 bg-transparent text-muted px-2 py-0"
                                        style={{ zIndex: 5 }}
                                    >
                                        <IconifyIcon icon="solar:close-circle-broken" className="fs-12" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div 
                        className={`border rounded p-1 flex-grow-1 ${sel.isDragOverExcluded ? 'bg-body-tertiary border-danger' : 'bg-body-tertiary bg-opacity-25'}`} 
                        style={{ 
                            height: '500px', 
                            overflowY: 'auto',
                            borderStyle: sel.isDragOverExcluded ? 'dashed' : 'solid',
                            borderWidth: '2px',
                            transition: 'all 0.2s ease-in-out'
                        }}
                        {...sel.excludedDropZone}
                    >
                        {sel.excludedLoading && sel.visibleExcludedEmployees.length === 0 ? (
                            <div className="d-flex flex-column align-items-center justify-content-center h-100 py-4">
                                <Spinner animation="border" variant="primary" size="sm" className="mb-2" />
                                <span className="text-muted fs-12">Loading excluded employees...</span>
                            </div>
                        ) : sel.visibleExcludedEmployees.length > 0 ? (
                            <div className="table-responsive">
                                <table className="table align-middle table-hover mb-0 employee-table" style={{ fontSize: '0.825rem' }}>
                                    <thead className="bg-light-subtle">
                                        <tr>
                                            <th style={tableHeaderStyle}>Employee</th>
                                            <th style={tableHeaderStyle}>Role & Department</th>
                                            <th style={tableHeaderStyle}>Payroll Location</th>
                                            <th style={tableHeaderStyle}>Why Excluded</th>
                                            <th className="sticky-action-header" style={{ ...tableHeaderStyle, width: '100px', textAlign: 'center' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sel.visibleExcludedEmployees.map((emp) => (
                                            <tr 
                                                key={emp.employee_id}
                                                draggable={true}
                                                onDragStart={(e) => sel.onDragStartFromExcluded(e, emp)}
                                                style={{ cursor: 'grab' }}
                                            >
                                                <td className="py-2">
                                                    <div className="d-flex align-items-center">
                                                        <IconifyIcon 
                                                            icon="solar:menu-dots-bold" 
                                                            className="text-muted me-2" 
                                                            style={{ cursor: 'grab', fontSize: '14px' }} 
                                                        />
                                                        <div className="d-flex flex-column">
                                                            <span className="fw-semibold text-body fs-13">{emp.employee_full_name}</span>
                                                            <span className="text-muted fs-11 font-monospace">{emp.employee_id}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-2">
                                                    <div className="d-flex flex-column">
                                                        <span className="text-body fs-13">{emp.designation || '—'}</span>
                                                        <span className="text-muted fs-11">{emp.department || '—'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-2">
                                                    <span className="fs-13">{emp.working_location || '—'}</span>
                                                </td>
                                                <td className="py-2">
                                                    <span className="fs-12 text-muted">{emp.excluded_reason || '—'}</span>
                                                </td>
                                                <td className="py-2 text-center sticky-action-col">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-soft-success p-0 d-inline-flex align-items-center justify-content-center border-0"
                                                        style={{ width: '26px', height: '26px', borderRadius: '4px' }}
                                                        onClick={() => sel.includeEmployee(emp)}
                                                        title="Include Employee"
                                                    >
                                                        <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                        {sel.hasMore && (
                                            <tr>
                                                <td colSpan={5} className="text-center py-2 border-0">
                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-link text-primary text-decoration-none"
                                                        disabled={sel.loadMoreLoading}
                                                        onClick={() => {
                                                            sel.loadMoreExcluded();
                                                        }}
                                                    >
                                                        {sel.loadMoreLoading ? (
                                                            <>
                                                                <Spinner animation="border" size="sm" className="me-2" />
                                                                Loading...
                                                            </>
                                                        ) : (
                                                            'Load More...'
                                                        )}
                                                    </button>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="d-flex flex-column align-items-center justify-content-center h-100 text-muted py-4">
                                <IconifyIcon icon="solar:inbox-broken" className="fs-32 mb-1" />
                                <span className="fs-12">
                                    {sel.hasMore 
                                        ? 'All loaded excluded employees on this page have been included.' 
                                        : (sel.excludedSearch || sel.excludedLocationFilter.length > 0 ? 'No matching excluded employees.' : 'No excluded employees.')
                                    }
                                </span>
                                {sel.hasMore && (
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary mt-3 px-3 py-1 fs-12 fw-semibold rounded-pill shadow-sm"
                                        disabled={sel.loadMoreLoading}
                                        onClick={() => {
                                            sel.loadMoreExcluded();
                                        }}
                                    >
                                        {sel.loadMoreLoading ? (
                                            <>
                                                <Spinner animation="border" size="sm" className="me-2" />
                                                Loading...
                                            </>
                                        ) : (
                                            'Load More Employees'
                                        )}
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </Col>
        </Row>
    </>
);
