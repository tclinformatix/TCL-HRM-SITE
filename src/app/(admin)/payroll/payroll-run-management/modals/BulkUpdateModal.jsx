'use client';

import React, { useState, useEffect } from 'react';
import { Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

export const BulkUpdateModal = ({ show, onHide, onApply, hasFilters }) => {
    const [column, setColumn] = useState('days_present');
    const [value, setValue] = useState('');
    const [scope, setScope] = useState('all');
    const [rule, setRule] = useState('overwrite');

    useEffect(() => {
        if (show) {
            setColumn('days_present');
            setValue('');
            setScope(hasFilters ? 'filtered' : 'all');
            setRule('overwrite');
        }
    }, [show, hasFilters]);

    const handleFormSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        onApply(column, value, scope, rule);
        onHide();
    };

    const isRemarks = column === 'remarks';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Bulk Update Spreadsheet"
            onSubmit={handleFormSubmit}
            submitLabel="Apply Bulk Changes"
            submitVariant="warning"
        >
            <p className="text-muted fs-13 mb-3">
                Quickly apply a value to multiple employee records in the spreadsheet at once.
            </p>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Target Column</Form.Label>
                <Form.Select 
                    value={column} 
                    onChange={(e) => {
                        setColumn(e.target.value);
                        setValue('');
                    }}
                    size="sm"
                >
                    <option value="days_present">Days Present</option>
                    <option value="days_absent">Days Absent</option>
                    <option value="days_late">Days Late</option>
                    <option value="days_half_day">Days Half Day</option>
                    <option value="days_on_leave">Days On Leave</option>
                    <option value="weekly_holidays">Weekly Holidays</option>
                    <option value="special_holidays">Special Holidays</option>
                    <option value="remarks">Remarks</option>
                </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Value to Apply</Form.Label>
                <Form.Control
                    type={isRemarks ? "text" : "number"}
                    step={isRemarks ? undefined : "0.5"}
                    min={isRemarks ? undefined : "0"}
                    placeholder={isRemarks ? "Enter remarks text..." : "Enter day count (e.g. 0, 1, 2.5)..."}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    size="sm"
                    required
                />
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Application Scope</Form.Label>
                <Form.Select 
                    value={scope} 
                    onChange={(e) => setScope(e.target.value)}
                    size="sm"
                >
                    <option value="all">All Employees in Run</option>
                    {hasFilters && <option value="filtered">Filtered Employees Only (Search Match)</option>}
                </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Application Rule</Form.Label>
                <Form.Select 
                    value={rule} 
                    onChange={(e) => setRule(e.target.value)}
                    size="sm"
                >
                    <option value="overwrite">Overwrite all existing values</option>
                    <option value="empty">Apply only to empty/blank cells</option>
                </Form.Select>
            </Form.Group>
        </AppModal>
    );
};

export default BulkUpdateModal;
