'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Button, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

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

    const handleCompanyChange = (newCompanyId) => {
        setSelectedCompany(newCompanyId);
    };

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
                rowErr.title = `Designation #${idx + 1}: Title is required.`;
                isValid = false;
            }
            const weightNum = Number(r.designation_weight);
            if (r.designation_weight === '' || isNaN(weightNum) || weightNum < 0) {
                rowErr.designation_weight = `Designation #${idx + 1}: Weight must be a non-negative number.`;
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
        if (!validate()) return;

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

    const hasAnyInvalidRow = rows.some((r) => !r.title?.trim());

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Bulk Create Designations"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={`Create ${rows.length} Designation${rows.length > 1 ? 's' : ''}`}
            submitting={submitting}
            submitDisabled={hasAnyInvalidRow || !selectedCompany}
        >
            <div className="d-flex flex-column gap-3">
                {/* Header Controls */}
                <Row className="align-items-center g-2 bg-light-subtle p-2 rounded border">
                    <Col md={5}>
                        <CompanyFilter
                            options={companies}
                            value={selectedCompany}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            label="Company"
                            required={true}
                            disabled={submitting}
                        />
                        {errors.company && (
                            <small className="text-danger d-block mt-1">{errors.company}</small>
                        )}
                    </Col>
                    <Col md={7} className="d-flex justify-content-end align-items-center gap-2 pt-3">
                        <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={handleAddRow}
                            disabled={submitting}
                            className="d-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                            Add Another Row
                        </Button>
                        <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => setRows([DEFAULT_ROW(), DEFAULT_ROW()])}
                            disabled={submitting}
                            className="d-flex align-items-center gap-1"
                        >
                            <IconifyIcon icon="solar:restart-broken" className="fs-16" />
                            Reset Rows
                        </Button>
                    </Col>
                </Row>

                {/* Rows Form List */}
                <div className="d-flex flex-column gap-3" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                    {rows.map((row, index) => {
                        const rowErr = errors[row.id] || {};
                        return (
                            <Card key={row.id} className="border shadow-none mb-0">
                                <Card.Header className="bg-light py-2 px-3 d-flex justify-content-between align-items-center">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge bg-primary fs-11">#{index + 1}</span>
                                        <span className="fw-semibold fs-13 text-dark">
                                            {row.title || 'New Designation'}
                                        </span>
                                    </div>
                                    {rows.length > 1 && (
                                        <Button
                                            variant="soft-danger"
                                            size="sm"
                                            onClick={() => handleRemoveRow(row.id)}
                                            disabled={submitting}
                                            className="p-1 line-height-1"
                                            title="Remove Row"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" className="fs-16 text-danger" />
                                        </Button>
                                    )}
                                </Card.Header>
                                <Card.Body className="p-3">
                                    <Row className="g-3 align-items-start">
                                        {/* Title */}
                                        <Col md={4}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">
                                                    Designation Title <span className="text-danger">*</span>
                                                </Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="e.g. Lead Database Engineer"
                                                    value={row.title}
                                                    onChange={(e) => handleRowChange(row.id, 'title', e.target.value)}
                                                    isInvalid={!!rowErr.title}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>

                                        {/* Weight */}
                                        <Col md={2}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">Weight</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    min={0}
                                                    placeholder="0"
                                                    value={row.designation_weight}
                                                    onChange={(e) => handleRowChange(row.id, 'designation_weight', e.target.value)}
                                                    isInvalid={!!rowErr.designation_weight}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>

                                        {/* Management & Executive Switches */}
                                        <Col md={3}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">Roles</Form.Label>
                                                <div className="d-flex align-items-center gap-3" style={{ minHeight: '37.5px' }}>
                                                    <Form.Check
                                                        type="switch"
                                                        id={`bulk-mgmt-${row.id}`}
                                                        label="Management"
                                                        className="mb-0 fs-13"
                                                        checked={row.is_management}
                                                        onChange={(e) => handleRowChange(row.id, 'is_management', e.target.checked)}
                                                        disabled={submitting}
                                                    />
                                                    <Form.Check
                                                        type="switch"
                                                        id={`bulk-exec-${row.id}`}
                                                        label="Executive"
                                                        className="mb-0 fs-13"
                                                        checked={row.is_executive}
                                                        onChange={(e) => handleRowChange(row.id, 'is_executive', e.target.checked)}
                                                        disabled={submitting}
                                                    />
                                                </div>
                                            </Form.Group>
                                        </Col>

                                        {/* Description */}
                                        <Col md={3}>
                                            <Form.Group className="d-flex flex-column">
                                                <Form.Label className="fw-semibold fs-13 mb-1">Description / Notes</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    placeholder="Brief responsibilities..."
                                                    value={row.description}
                                                    onChange={(e) => handleRowChange(row.id, 'description', e.target.value)}
                                                    disabled={submitting}
                                                />
                                            </Form.Group>
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </AppModal>
    );
};

export default BulkCreateDesignationModal;
