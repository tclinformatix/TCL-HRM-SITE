'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Form, Spinner } from 'react-bootstrap';
import {
    AppButton,
    AppModal,
    IconifyIcon,
    TableSearch,
    UniversalSearchableDropdown,
    showToast,
} from '@/core';
import { payrollRunApi } from '../utils/payrollRunApi';

/**
 * Add employees to a run that has already been calculated.
 *
 * The alternative was editing the run's employee list and pressing Calculate again, which
 * deletes and rebuilds every record — losing every manual edit on the sheet, and re-running
 * the whole payroll to add one person. This calculates only the people being added, with
 * the run's own stored settings, and leaves everyone else untouched.
 *
 * The candidate list comes from the backend, which applies the same eligibility rules the
 * run was created under: employed during the pay period, holding a salary structure that
 * covers it, and not already carried by another run in the same period.
 */
export const AddEmployeesModal = ({ show, onHide, payrollRunId, locations = [], onAdded }) => {
    const [candidates, setCandidates] = useState([]);
    const [selected, setSelected] = useState([]);
    const [search, setSearch] = useState('');
    const [locationId, setLocationId] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const loadCandidates = useCallback(async () => {
        if (!payrollRunId) return;
        setLoading(true);
        try {
            const data = await payrollRunApi.addableEmployees(payrollRunId, {
                location_ids: locationId ? [locationId] : [],
                search,
            });
            setCandidates(Array.isArray(data) ? data : []);
        } catch (error) {
            showToast(error.message || 'Failed to load employees', 'error');
            setCandidates([]);
        } finally {
            setLoading(false);
        }
    }, [payrollRunId, locationId, search]);

    useEffect(() => {
        if (!show) return;
        loadCandidates();
    }, [show, loadCandidates]);

    useEffect(() => {
        if (show) return;
        // Reset on close, so reopening never shows a stale list of people who may since
        // have been added by someone else.
        setCandidates([]);
        setSelected([]);
        setSearch('');
        setLocationId('');
    }, [show]);

    const allSelected = useMemo(
        () => candidates.length > 0 && selected.length === candidates.length,
        [candidates, selected]
    );

    const toggle = (employeeId) => {
        setSelected(prev => (
            prev.includes(employeeId)
                ? prev.filter(id => id !== employeeId)
                : [...prev, employeeId]
        ));
    };

    const toggleAll = () => {
        setSelected(allSelected ? [] : candidates.map(c => c.employee_id));
    };

    const handleSubmit = async (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (selected.length === 0) {
            showToast('Select at least one employee to add', 'warning');
            return;
        }

        setSubmitting(true);
        try {
            const result = await payrollRunApi.addEmployees(payrollRunId, {
                employee_ids: selected,
            });
            showToast(result?.message || 'Employees added', 'success');
            // Per-employee failures are reported rather than swallowed: the rest of the
            // batch still went through, and the operator needs to know who did not.
            (result?.errors || []).forEach(error => showToast(error, 'warning'));
            onAdded?.(result);
            onHide();
        } catch (error) {
            showToast(error.message || 'Failed to add employees', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Add Employees to Payroll Run"
            showFooter={true}
            submitLabel={selected.length ? `Add & Calculate (${selected.length})` : 'Add & Calculate'}
            submitVariant="primary"
            onSubmit={handleSubmit}
            submitting={submitting}
            submitDisabled={submitting || selected.length === 0}
            cancelLabel="Cancel"
            cancelVariant="outline-secondary"
            centered={true}
            size="lg"
        >
            <p className="text-muted fs-13">
                Only the employees you add are calculated. Existing records, including any
                manual edits on the sheet, are left exactly as they are.
            </p>

            <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
                <TableSearch
                    placeholder="Search employee, ID..."
                    value={search}
                    onChange={setSearch}
                    disabled={loading || submitting}
                />
                {locations.length > 1 && (
                    <div style={{ minWidth: '200px' }}>
                        <UniversalSearchableDropdown
                            size="sm"
                            name="candidate_location"
                            options={locations.map((loc) => ({
                                value: String(loc.id),
                                label: loc.name,
                            }))}
                            value={locationId}
                            onValueChange={(val) => setLocationId(val || '')}
                            placeholder="All run locations"
                            disabled={loading || submitting}
                            showIcon={false}
                            isClearable
                        />
                    </div>
                )}
                <AppButton
                    variant="outline-secondary"
                    size="sm"
                    onClick={toggleAll}
                    disabled={loading || submitting || candidates.length === 0}
                >
                    {allSelected ? 'Deselect All' : 'Select All'}
                </AppButton>
            </div>

            {loading ? (
                <div className="text-center py-4">
                    <Spinner animation="border" size="sm" className="text-primary" />
                    <span className="ms-2 text-muted fs-13">Loading eligible employees...</span>
                </div>
            ) : candidates.length === 0 ? (
                <div className="text-center py-4 text-muted">
                    <IconifyIcon icon="solar:users-group-rounded-broken" width="32" height="32" className="mb-2 d-block mx-auto" />
                    <div className="fs-13">No eligible employee found.</div>
                    <div className="fs-12">
                        They may already be in this pay period, have no salary structure
                        covering it, or not be employed during it.
                    </div>
                </div>
            ) : (
                <div className="border rounded" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                    <table className="table table-sm table-hover mb-0 fs-13">
                        <thead className="sticky-top bg-body-secondary">
                            <tr>
                                <th style={{ width: '40px' }}></th>
                                <th>Employee ID</th>
                                <th>Name</th>
                                <th>Department</th>
                                <th>Designation</th>
                                <th>Location</th>
                            </tr>
                        </thead>
                        <tbody>
                            {candidates.map(candidate => (
                                <tr
                                    key={candidate.employee_id}
                                    onClick={() => !submitting && toggle(candidate.employee_id)}
                                    style={{ cursor: submitting ? 'default' : 'pointer' }}
                                >
                                    <td>
                                        <Form.Check
                                            type="checkbox"
                                            checked={selected.includes(candidate.employee_id)}
                                            onChange={() => toggle(candidate.employee_id)}
                                            disabled={submitting}
                                            aria-label={`Select ${candidate.employee_id}`}
                                        />
                                    </td>
                                    <td className="font-monospace">{candidate.employee_id}</td>
                                    <td className="fw-medium">{candidate.employee_full_name}</td>
                                    <td className="text-muted">{candidate.department}</td>
                                    <td className="text-muted">{candidate.designation}</td>
                                    <td className="text-muted">{candidate.payroll_location || candidate.working_location}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AppModal>
    );
};

export default AddEmployeesModal;
