'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Alert, Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const MONTH_OPTIONS = [
    { value: '1', label: 'January' },
    { value: '2', label: 'February' },
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' },
    { value: '6', label: 'June' },
    { value: '7', label: 'July' },
    { value: '8', label: 'August' },
    { value: '9', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
];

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

    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        return Array.from({ length: 5 }, (_, i) => {
            const y = currentYear - 2 + i;
            return { value: String(y), label: String(y) };
        });
    }, []);

    // Reset fields on show
    useEffect(() => {
        if (show) {
            setMonth(String(new Date().getMonth() + 1));
            setYear(String(new Date().getFullYear()));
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
                        <UniversalSearchableDropdown
                            name="month"
                            options={MONTH_OPTIONS}
                            value={month}
                            onChange={(e) => {
                                setMonth(e.target.value);
                                setError('');
                            }}
                            placeholder="Select Month..."
                            showIcon={false}
                            disabled={submitting}
                            isClearable={false}
                        />
                    </Form.Group>
                </Col>
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fw-medium">
                            Year <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            name="year"
                            options={yearOptions}
                            value={year}
                            onChange={(e) => {
                                setYear(e.target.value);
                                setError('');
                            }}
                            placeholder="Select Year..."
                            showIcon={false}
                            disabled={submitting}
                            isClearable={false}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default PayrollExportModal;

