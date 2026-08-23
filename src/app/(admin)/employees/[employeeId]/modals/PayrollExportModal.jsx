'use client';

import React, { useState, useEffect } from 'react';
import { Alert, Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const PayrollExportModal = ({
    show,
    onHide,
    employeeName = '',
    employeeId = '',
    uiPermissions = {},
    onSubmit,
    submitting = false
}) => {
    const [month, setMonth] = useState('');
    const [year, setYear] = useState('');
    const [exportFormat, setExportFormat] = useState('pdf');
    const [error, setError] = useState('');

    // Reset fields on show
    useEffect(() => {
        if (show) {
            setMonth(new Date().getMonth() + 1);
            setYear(new Date().getFullYear());
            setExportFormat('pdf');
            setError('');
        }
    }, [show]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!month || !year) {
            setError('Please select both month and year');
            return;
        }
        onSubmit({
            month: parseInt(month, 10),
            year: parseInt(year, 10),
            format: exportFormat
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <>
                    <IconifyIcon icon="solar:document-broken" className="me-2" />
                    Export Payroll Statement
                </>
            }
            onSubmit={handleSubmit}
            submitLabel="Export Statement"
            submitIcon="solar:download-broken"
            submitDisabled={!month || !year || submitting}
            submitting={submitting}
            cancelLabel="Cancel"
            backdrop="static"
        >
            <Alert variant="info" className="mb-4 text-start">
                <h6 className="alert-heading">
                    <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                    Export Information
                </h6>
                <div className="mb-2">
                    <strong>Employee:</strong> {employeeName}
                </div>
                <div className="mb-2">
                    <strong>Employee ID:</strong> {employeeId}
                </div>
                <div className="mb-0">
                    Select the month and year for the payroll statement you want to export.
                </div>
            </Alert>

            {error && (
                <Alert variant="danger" className="mb-3 text-start">
                    <IconifyIcon icon="solar:danger-circle-broken" className="me-2" />
                    {error}
                </Alert>
            )}

            {uiPermissions.canExportExcel && (
                <Row className="mb-3 text-start">
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-medium">
                                Export Format <span className="text-danger">*</span>
                            </Form.Label>
                            <div className="d-flex gap-3">
                                <Form.Check
                                    type="radio"
                                    id="format-pdf"
                                    name="exportFormat"
                                    label="PDF Format"
                                    checked={exportFormat === 'pdf'}
                                    onChange={() => setExportFormat('pdf')}
                                    disabled={submitting}
                                />
                                <Form.Check
                                    type="radio"
                                    id="format-excel"
                                    name="exportFormat"
                                    label="Excel Format"
                                    checked={exportFormat === 'excel'}
                                    onChange={() => setExportFormat('excel')}
                                    disabled={submitting}
                                />
                            </div>
                        </Form.Group>
                    </Col>
                </Row>
            )}

            <Row className="mb-3 text-start">
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-medium">
                            Month <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                            value={month}
                            onChange={(e) => {
                                setMonth(e.target.value);
                                setError('');
                            }}
                            disabled={submitting}
                        >
                            <option value="">Select Month...</option>
                            <option value="1">January</option>
                            <option value="2">February</option>
                            <option value="3">March</option>
                            <option value="4">April</option>
                            <option value="5">May</option>
                            <option value="6">June</option>
                            <option value="7">July</option>
                            <option value="8">August</option>
                            <option value="9">September</option>
                            <option value="10">October</option>
                            <option value="11">November</option>
                            <option value="12">December</option>
                        </Form.Select>
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-medium">
                            Year <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Select
                            value={year}
                            onChange={(e) => {
                                setYear(e.target.value);
                                setError('');
                            }}
                            disabled={submitting}
                        >
                            <option value="">Select Year...</option>
                            {Array.from({ length: 5 }, (_, i) => {
                                const y = new Date().getFullYear() - 2 + i;
                                return (
                                    <option key={y} value={y}>{y}</option>
                                );
                            })}
                        </Form.Select>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default PayrollExportModal;
