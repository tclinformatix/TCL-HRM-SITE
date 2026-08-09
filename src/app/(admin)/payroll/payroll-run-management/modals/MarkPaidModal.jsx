'use client';

import React, { useState, useEffect } from 'react';
import { Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

export const MarkPaidModal = ({ show, onHide, onSubmit, employees, submitting }) => {
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (show && employees) {
            const initialSelected = new Set(
                employees.filter(emp => !emp.is_paid).map(emp => emp.id)
            );
            setSelectedIds(initialSelected);
            setSearchTerm('');
        }
    }, [show, employees]);

    const filtered = (employees || []).filter(emp =>
        emp.employee_full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const allFilteredAreSelected = filtered.length > 0 && filtered.every(emp => selectedIds.has(emp.id));

    const handleCheckboxChange = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const handleToggleAll = (checked) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            filtered.forEach(emp => {
                if (checked) {
                    next.add(emp.id);
                } else {
                    next.delete(emp.id);
                }
            });
            return next;
        });
    };

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onSubmit(Array.from(selectedIds));
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Disburse Payroll"
            onSubmit={handleFormSubmit}
            submitLabel="Disburse All"
            submitVariant="success"
            submitting={submitting}
        >
            <style dangerouslySetInnerHTML={{
                __html: `
                .custom-checkbox-container {
                    display: inline-flex;
                    align-items: center;
                    cursor: pointer;
                    user-select: none;
                    position: relative;
                }
                .custom-checkbox-input {
                    position: absolute;
                    opacity: 0;
                    cursor: pointer;
                    height: 0;
                    width: 0;
                }
                .custom-checkbox-box {
                    height: 18px;
                    width: 18px;
                    background-color: #ffffff;
                    border: 2px solid #cbd5e1;
                    border-radius: 4px;
                    margin-right: 10px;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    flex-shrink: 0;
                    position: relative;
                }
                .custom-checkbox-container:hover .custom-checkbox-box {
                    border-color: #7c3aed;
                    background-color: #f5f3ff;
                }
                .custom-checkbox-input:checked ~ .custom-checkbox-box {
                    background-color: #7c3aed;
                    border-color: #7c3aed;
                    box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.15);
                }
                .custom-checkbox-box::after {
                    content: "";
                    position: absolute;
                    display: none;
                    width: 5px;
                    height: 10px;
                    border: solid white;
                    border-width: 0 2px 2px 0;
                    transform: rotate(45deg);
                    top: 1px;
                    left: 5px;
                }
                .custom-checkbox-input:checked ~ .custom-checkbox-box::after {
                    display: block;
                }
                .custom-checkbox-input:disabled ~ .custom-checkbox-box {
                    background-color: #f1f5f9;
                    border-color: #e2e8f0;
                    cursor: not-allowed;
                }
                .custom-checkbox-input:disabled ~ .custom-checkbox-box::after {
                    border-color: #cbd5e1;
                }
                .custom-checkbox-label {
                    font-size: 13px;
                    color: #334155;
                    font-weight: 500;
                    display: flex;
                    align-items: center;
                }
                .hover-row {
                    transition: background-color 0.15s ease;
                }
                .hover-row:hover {
                    background-color: #f8fafc;
                }
            `
            }} />

            <p className="text-muted fs-13 mb-3">
                Select the employees whom you want to disburse payments for. By default, all unpaid employees are selected.
            </p>

            <Form.Group className="mb-2">
                <Form.Control
                    type="text"
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    size="sm"
                />
            </Form.Group>

            <div className="d-flex align-items-center justify-content-between mb-2 px-2 py-2 bg-light rounded fs-12 fw-semibold">
                <label className="custom-checkbox-container d-flex align-items-center mb-0">
                    <input
                        type="checkbox"
                        className="custom-checkbox-input"
                        id="select-all-disburse"
                        checked={allFilteredAreSelected}
                        onChange={(e) => handleToggleAll(e.target.checked)}
                    />
                    <span className="custom-checkbox-box" />
                    <span className="custom-checkbox-label">Select All</span>
                </label>
                <span className="text-muted fs-11">
                    {selectedIds.size} / {(employees || []).length} Selected
                </span>
            </div>

            <div className="border rounded overflow-auto p-2 bg-white" style={{ maxHeight: '250px' }}>
                {filtered.length > 0 ? (
                    filtered.map((emp) => (
                        <div key={emp.id} className="d-flex align-items-center justify-content-between py-2 px-2 border-bottom border-light fs-13 hover-row">
                            <label className="custom-checkbox-container d-flex align-items-center mb-0" style={{ cursor: emp.is_paid ? 'not-allowed' : 'pointer' }}>
                                <input
                                    type="checkbox"
                                    className="custom-checkbox-input"
                                    id={`emp-disburse-${emp.id}`}
                                    checked={selectedIds.has(emp.id)}
                                    onChange={() => handleCheckboxChange(emp.id)}
                                    disabled={emp.is_paid}
                                />
                                <span className="custom-checkbox-box" />
                                <span className="custom-checkbox-label">
                                    <strong className="font-monospace text-dark-emphasis">{emp.id}</strong>
                                    <span className="text-secondary ms-2">- {emp.employee_full_name}</span>
                                </span>
                            </label>
                            {emp.is_paid && <span className="badge bg-success-subtle text-success fs-10 px-2 py-1">Paid</span>}
                        </div>
                    ))
                ) : (
                    <div className="text-center text-muted fs-12 py-3">No employees found.</div>
                )}
            </div>
        </AppModal>
    );
};
