'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Form } from 'react-bootstrap';
import { AppModal, UniversalSearchableDropdown } from '@/core';

const COLUMN_OPTIONS = [
    { value: 'days_present', label: 'Days Present' },
    { value: 'days_absent', label: 'Days Absent' },
    { value: 'days_late', label: 'Days Late' },
    { value: 'days_half_day', label: 'Days Half Day' },
    { value: 'days_on_leave', label: 'Days On Leave' },
    { value: 'weekly_holidays', label: 'Weekly Holidays' },
    { value: 'special_holidays', label: 'Special Holidays' },
    { value: 'remarks', label: 'Remarks' },
];

const RULE_OPTIONS = [
    { value: 'overwrite', label: 'Overwrite all existing values' },
    { value: 'empty', label: 'Apply only to empty/blank cells' },
];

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

    const scopeOptions = useMemo(
        () => [
            { value: 'all', label: 'All Employees in Run' },
            ...(hasFilters
                ? [{ value: 'filtered', label: 'Filtered Employees Only (Search Match)' }]
                : []),
        ],
        [hasFilters]
    );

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
                <UniversalSearchableDropdown
                    name="bulk_column"
                    size="sm"
                    options={COLUMN_OPTIONS}
                    value={column}
                    onValueChange={(val) => {
                        setColumn(val || 'days_present');
                        setValue('');
                    }}
                    showIcon={false}
                    isClearable={false}
                />
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Value to Apply</Form.Label>
                <Form.Control
                    type={isRemarks ? 'text' : 'number'}
                    step={isRemarks ? undefined : '0.5'}
                    min={isRemarks ? undefined : '0'}
                    placeholder={isRemarks ? 'Enter remarks text...' : 'Enter day count (e.g. 0, 1, 2.5)...'}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    size="sm"
                    required
                />
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Application Scope</Form.Label>
                <UniversalSearchableDropdown
                    name="bulk_scope"
                    size="sm"
                    options={scopeOptions}
                    value={scope}
                    onValueChange={(val) => setScope(val || 'all')}
                    showIcon={false}
                    isClearable={false}
                />
            </Form.Group>

            <Form.Group className="mb-3">
                <Form.Label className="fw-semibold fs-12 text-secondary">Application Rule</Form.Label>
                <UniversalSearchableDropdown
                    name="bulk_rule"
                    size="sm"
                    options={RULE_OPTIONS}
                    value={rule}
                    onValueChange={(val) => setRule(val || 'overwrite')}
                    showIcon={false}
                    isClearable={false}
                />
            </Form.Group>
        </AppModal>
    );
};

export default BulkUpdateModal;
