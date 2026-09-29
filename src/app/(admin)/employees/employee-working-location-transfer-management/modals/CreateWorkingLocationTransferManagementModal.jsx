'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { workingLocationTransferManagementApi } from '../utils/workingLocationTransferManagementApi';

const getTodayDate = () => new Date().toISOString().split('T')[0];

const INITIAL_FORM = {
    company: '',
    employee: '',
    transferred_location: '',
    transfer_date: getTodayDate(),
    reason: '',
};

const CreateWorkingLocationTransferManagementModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [employees, setEmployees] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loadingMetadata, setLoadingMetadata] = useState(false);
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    // Initialize company and form state on modal open
    useEffect(() => {
        if (show) {
            const initialCompany =
                preselectedCompany ||
                (companies.length > 0 ? String(companies[0].id) : '');

            setFormData({
                ...INITIAL_FORM,
                company: initialCompany,
                transfer_date: getTodayDate(),
            });
            setShowValidationErrors(false);
        }
    }, [show, preselectedCompany, companies]);

    // Fetch employees and locations whenever company changes
    useEffect(() => {
        let isCancelled = false;

        const fetchCompanyData = async () => {
            if (!formData.company) {
                setEmployees([]);
                setLocations([]);
                return;
            }
            setLoadingMetadata(true);
            try {
                const [empList, locList] = await Promise.all([
                    workingLocationTransferManagementApi.getAllEmployees(formData.company),
                    workingLocationTransferManagementApi.getAllLocations(formData.company),
                ]);

                if (!isCancelled) {
                    setEmployees(empList || []);
                    setLocations(locList || []);
                }
            } catch (err) {
                console.error('[CreateWorkingLocationTransferManagementModal] Failed to load metadata:', err);
                if (!isCancelled) {
                    setEmployees([]);
                    setLocations([]);
                }
            } finally {
                if (!isCancelled) {
                    setLoadingMetadata(false);
                }
            }
        };

        if (show && formData.company) {
            fetchCompanyData();
        }

        return () => {
            isCancelled = true;
        };
    }, [formData.company, show]);

    const employeeOptions = useMemo(
        () =>
            employees.map((emp) => {
                const fullName = [
                    emp.employee_first_name,
                    emp.employee_middle_name,
                    emp.employee_last_name,
                ]
                    .filter(Boolean)
                    .join(' ');
                const dept = emp.employee_department__name ? ` - ${emp.employee_department__name}` : '';
                const desig = emp.employee_designation__title ? ` (${emp.employee_designation__title})` : '';
                return {
                    value: emp.employee_id,
                    label: `${fullName} [${emp.employee_id}]${dept}${desig}`,
                };
            }),
        [employees]
    );

    const locationOptions = useMemo(
        () =>
            locations.map((loc) => ({
                value: String(loc.id),
                label: loc.location_code ? `${loc.name} (${loc.location_code})` : loc.name,
            })),
        [locations]
    );

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'company') {
                next.employee = '';
                next.transferred_location = '';
            }
            return next;
        });
    };

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.company && companies.length > 0) {
            errors.company = 'Please select a company.';
        }
        if (!formData.employee) {
            errors.employee = 'Employee selection is required.';
        }
        if (!formData.transferred_location) {
            errors.transferred_location = 'Transferred location is required.';
        }
        if (!formData.transfer_date) {
            errors.transfer_date = 'Transfer effective date is required.';
        }
        if (!formData.reason?.trim()) {
            errors.reason = 'Reason for transfer is required.';
        }
        return errors;
    }, [formData, companies.length]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid) return;

        const payload = {
            employee: formData.employee,
            transferred_location: Number(formData.transferred_location),
            transfer_date: formData.transfer_date,
            reason: formData.reason.trim(),
        };

        onSubmit?.(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Working Location Transfer Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Creating...' : 'Create Transfer Request'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleChange('company', e.target.value)}
                            disabled={submitting}
                        />
                    </Col>

                    {/* 2. Employee Selection */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold d-flex justify-content-between align-items-center">
                                <span>
                                    Target Employee <span className="text-danger">*</span>
                                </span>
                                {loadingMetadata && (
                                    <span className="text-muted fs-11 d-flex align-items-center gap-1">
                                        <Spinner animation="border" size="sm" />
                                        Loading employees...
                                    </span>
                                )}
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={employeeOptions}
                                value={formData.employee}
                                onChange={(e) => handleChange('employee', e.target.value)}
                                placeholder={loadingMetadata ? 'Loading employees...' : 'Search & select employee...'}
                                name="employee"
                                showIcon={false}
                                isClearable={true}
                                disabled={loadingMetadata || !formData.company}
                                isInvalid={showValidationErrors && Boolean(validationErrors.employee)}
                            />
                            {showValidationErrors && validationErrors.employee && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.employee}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Destination Working Location */}
                    <Col md={8}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Destination Working Location <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={locationOptions}
                                value={formData.transferred_location}
                                onChange={(e) => handleChange('transferred_location', e.target.value)}
                                placeholder={loadingMetadata ? 'Loading locations...' : 'Select destination location...'}
                                name="transferred_location"
                                showIcon={false}
                                isClearable={true}
                                disabled={loadingMetadata || !formData.company}
                                isInvalid={showValidationErrors && Boolean(validationErrors.transferred_location)}
                            />
                            {showValidationErrors && validationErrors.transferred_location && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.transferred_location}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Transfer Effective Date */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.transfer_date}
                                onChange={(e) => handleChange('transfer_date', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.transfer_date)}
                            />
                            {showValidationErrors && validationErrors.transfer_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.transfer_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Transfer Reason & Justification */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Transfer Reason & Justification <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Explain the business, operational, or personal reason for this location transfer..."
                                value={formData.reason}
                                onChange={(e) => handleChange('reason', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.reason)}
                            />
                            {showValidationErrors && validationErrors.reason && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.reason}
                                </div>
                            )}
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateWorkingLocationTransferManagementModal;
