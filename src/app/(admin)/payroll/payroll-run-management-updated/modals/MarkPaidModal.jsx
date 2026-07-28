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
            title="Mark Payroll as Paid"
            onSubmit={handleFormSubmit}
            submitLabel="Mark as Paid"
            submitVariant="info"
            submitting={submitting}
        >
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

            <div className="d-flex align-items-center justify-content-between mb-2 px-2 py-1.5 bg-light rounded fs-12 fw-semibold">
                <Form.Check
                    type="checkbox"
                    id="select-all-disburse"
                    label="Select All"
                    checked={allFilteredAreSelected}
                    onChange={(e) => handleToggleAll(e.target.checked)}
                />
                <span className="text-muted">
                    {selectedIds.size} / {(employees || []).length} Selected
                </span>
            </div>

            <div className="border rounded overflow-auto p-2 bg-white" style={{ maxHeight: '250px' }}>
                {filtered.length > 0 ? (
                    filtered.map((emp) => (
                        <div key={emp.id} className="d-flex align-items-center justify-content-between py-2 px-2 border-bottom border-light fs-13">
                            <Form.Check
                                type="checkbox"
                                id={`emp-disburse-${emp.id}`}
                                label={
                                    <span className="ms-1">
                                        <strong className="font-monospace text-dark">{emp.id}</strong> - {emp.employee_full_name}
                                    </span>
                                }
                                checked={selectedIds.has(emp.id)}
                                onChange={() => handleCheckboxChange(emp.id)}
                                disabled={emp.is_paid}
                            />
                            {emp.is_paid && <span className="badge bg-success-subtle text-success fs-10">Paid</span>}
                        </div>
                    ))
                ) : (
                    <div className="text-center text-muted fs-12 py-3">No employees found.</div>
                )}
            </div>
        </AppModal>
    );
};
