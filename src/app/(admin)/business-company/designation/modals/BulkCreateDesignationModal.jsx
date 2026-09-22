'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Table } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import CompanyFilter from '@/components/ui/CompanyFilter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';

const DEFAULT_ROW = () => ({
    id: Math.random().toString(36).substring(2, 11),
    title: '',
    designation_weight: 0,
    is_management: false,
    is_executive: false,
    description: '',
});

const BulkCreateDesignationModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [selectedCompany, setSelectedCompany] = useState('');
    const [rows, setRows] = useState([DEFAULT_ROW(), DEFAULT_ROW()]);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setSelectedCompany(initialCompany);
            setRows([DEFAULT_ROW(), DEFAULT_ROW()]);
            setErrors({});
        }
    }, [show, preselectedCompany, companies]);

    const handleAddRow = () => {
        setRows((prev) => [...prev, DEFAULT_ROW()]);
    };

    const handleRemoveRow = (rowId) => {
        if (rows.length <= 1) return;
        setRows((prev) => prev.filter((r) => r.id !== rowId));
        setErrors((prev) => {
            const next = { ...prev };
            delete next[rowId];
            return next;
        });
    };

    const handleRowChange = (rowId, key, value) => {
        setRows((prev) =>
            prev.map((r) => (r.id === rowId ? { ...r, [key]: value } : r))
        );
        if (errors[rowId]?.[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                if (next[rowId]) {
                    delete next[rowId][key];
                    if (Object.keys(next[rowId]).length === 0) delete next[rowId];
                }
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};
        let isValid = true;

        if (!selectedCompany) {
            newErrors.company = 'Company is required.';
            isValid = false;
        }

        rows.forEach((r, idx) => {
            const rowErr = {};
            if (!r.title?.trim()) {
                rowErr.title = `Title is required`;
                isValid = false;
            }
            const weightNum = Number(r.designation_weight);
            if (r.designation_weight === '' || isNaN(weightNum) || weightNum < 0) {
                rowErr.designation_weight = `Must be >= 0`;
                isValid = false;
            }

            if (Object.keys(rowErr).length > 0) {
                newErrors[r.id] = rowErr;
            }
        });

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) {
            showToast('Please resolve the validation errors before submitting.', 'warning');
            return;
        }

        const designations = rows.map((r) => ({
            company: Number(selectedCompany),
            title: r.title.trim(),
            designation_weight: Number(r.designation_weight) || 0,
            is_management: Boolean(r.is_management),
            is_executive: Boolean(r.is_executive),
            description: r.description?.trim() || '',
        }));

        onSubmit({ designations });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            size="xl"
            centered
            title="Bulk Create Designations (Manual Batch)"
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3 mb-3 align-items-center">
                    <Col xs={12} md={6}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => setSelectedCompany(e.target.value)}
                            label="Company"
                            required={true}
                            disabled={submitting}
                        />
                        {errors.company && (
                            <div className="text-danger fs-12 mt-1">{errors.company}</div>
                        )}
                    </Col>
                    <Col xs={12} md={6} className="text-md-end">
                        <AppButton
                            variant="outline-primary"
                            size="sm"
                            onClick={handleAddRow}
                            disabled={submitting}
                            icon="solar:add-circle-broken"
                        >
                            Add Designation Row
                        </AppButton>
                    </Col>
                </Row>

                <div className="table-responsive border rounded-3 mb-3" style={{ maxHeight: 380, overflowY: 'auto' }}>
                    <Table size="sm" bordered hover className="mb-0 fs-12 align-middle">
                        <thead className="table-light sticky-top">
                            <tr>
                                <th style={{ width: 40 }} className="text-center">#</th>
                                <th style={{ minWidth: 200 }}>Designation Title *</th>
                                <th style={{ width: 110 }}>Weight</th>
                                <th style={{ width: 110 }} className="text-center">Management</th>
                                <th style={{ width: 110 }} className="text-center">Executive</th>
                                <th style={{ minWidth: 220 }}>Description</th>
                                <th style={{ width: 50 }} className="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row, idx) => {
                                const rowErr = errors[row.id] || {};
                                return (
                                    <tr key={row.id}>
                                        <td className="text-center fw-semibold text-muted">
                                            {idx + 1}
                                        </td>
                                        <td>
                                            <Form.Control
                                                size="sm"
                                                type="text"
                                                placeholder="e.g. Lead Software Engineer"
                                                value={row.title}
                                                onChange={(e) => handleRowChange(row.id, 'title', e.target.value)}
                                                isInvalid={Boolean(rowErr.title)}
                                                disabled={submitting}
                                            />
                                            {rowErr.title && (
                                                <Form.Control.Feedback type="invalid" className="fs-11">
                                                    {rowErr.title}
                                                </Form.Control.Feedback>
                                            )}
                                        </td>
                                        <td>
                                            <Form.Control
                                                size="sm"
                                                type="number"
                                                min="0"
                                                value={row.designation_weight}
                                                onChange={(e) => handleRowChange(row.id, 'designation_weight', e.target.value)}
                                                isInvalid={Boolean(rowErr.designation_weight)}
                                                disabled={submitting}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <Form.Check
                                                type="switch"
                                                id={`mgmt-switch-${row.id}`}
                                                checked={row.is_management}
                                                onChange={(e) => handleRowChange(row.id, 'is_management', e.target.checked)}
                                                disabled={submitting}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <Form.Check
                                                type="switch"
                                                id={`exec-switch-${row.id}`}
                                                checked={row.is_executive}
                                                onChange={(e) => handleRowChange(row.id, 'is_executive', e.target.checked)}
                                                disabled={submitting}
                                            />
                                        </td>
                                        <td>
                                            <Form.Control
                                                size="sm"
                                                type="text"
                                                placeholder="Role summary / responsibilities"
                                                value={row.description}
                                                onChange={(e) => handleRowChange(row.id, 'description', e.target.value)}
                                                disabled={submitting}
                                            />
                                        </td>
                                        <td className="text-center">
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-link text-danger p-0"
                                                onClick={() => handleRemoveRow(row.id)}
                                                disabled={rows.length <= 1 || submitting}
                                                title="Remove Row"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-18" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </Table>
                </div>

                <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                    <AppButton variant="outline-secondary" size="sm" onClick={onHide} disabled={submitting}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="sm"
                        type="submit"
                        disabled={submitting || !selectedCompany}
                        icon={submitting ? undefined : 'solar:documents-minimalistic-broken'}
                    >
                        {submitting ? 'Creating Designations...' : `Create ${rows.length} Designation${rows.length === 1 ? '' : 's'}`}
                    </AppButton>
                </div>
            </Form>
        </AppModal>
    );
};

export default BulkCreateDesignationModal;
