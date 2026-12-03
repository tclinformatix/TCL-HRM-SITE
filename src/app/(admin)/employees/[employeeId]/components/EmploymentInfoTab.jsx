'use client';

import React, { useState } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import CardEditActions from '@/components/ui/CardEditActions';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { showToast } from '@/utils/toast';
import { updateEmployee } from '@/helpers/employeeData';
import StatusBadge from '@/components/ui/StatusBadge';
import { DetailsField } from '@/components/details/DetailsCard';

const EmploymentInfoTab = ({
    employee,
    companies = [],
    departments = [],
    designations = [],
    locations = [],
    onRefresh,
    uiPermissions = {}
}) => {
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [form, setForm] = useState({
        employee_first_name: '',
        employee_middle_name: '',
        employee_last_name: '',
        employee_company: '',
        employee_department: '',
        employee_designation: '',
        employee_appointment_location: '',
        employee_working_location: '',
        employee_salary_location: '',
        employee_status: 'Active',
        employee_hiring_date: '',
        employee_joining_date: '',
        employee_resigned_date: '',
        employee_termination_date: '',
        employee_retired_date: '',
        employee_inactive_date: ''
    });

    const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        return dateString.substring(0, 10);
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Set';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const handleStartEdit = () => {
        setForm({
            employee_first_name: employee.employee_first_name || '',
            employee_middle_name: employee.employee_middle_name || '',
            employee_last_name: employee.employee_last_name || '',
            employee_company: employee.employee_company?.toString() || '',
            employee_department: employee.employee_department?.toString() || '',
            employee_designation: employee.employee_designation?.toString() || '',
            employee_appointment_location: employee.employee_appointment_location?.toString() || '',
            employee_working_location: employee.employee_working_location?.toString() || '',
            employee_salary_location: employee.employee_salary_location?.toString() || '',
            employee_status: employee.employee_status || 'Active',
            employee_hiring_date: formatDateForInput(employee.employee_hiring_date),
            employee_joining_date: formatDateForInput(employee.employee_joining_date),
            employee_resigned_date: formatDateForInput(employee.employee_resigned_date),
            employee_termination_date: formatDateForInput(employee.employee_termination_date),
            employee_retired_date: formatDateForInput(employee.employee_retired_date),
            employee_inactive_date: formatDateForInput(employee.employee_inactive_date)
        });
        setIsEditing(true);
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmitting(true);

        try {
            if (!form.employee_first_name.trim()) {
                throw new Error('First Name is required.');
            }
            if (!form.employee_last_name.trim()) {
                throw new Error('Last Name is required.');
            }

            const hiringDate = form.employee_hiring_date ? new Date(form.employee_hiring_date) : null;
            const joiningDate = form.employee_joining_date ? new Date(form.employee_joining_date) : null;

            if (hiringDate && joiningDate && joiningDate < hiringDate) {
                throw new Error('Joining date cannot be before hiring date.');
            }

            if (form.employee_status === 'Resigned') {
                if (!form.employee_resigned_date) {
                    throw new Error('Resigned date is required when status is Resigned.');
                }
                if (joiningDate && new Date(form.employee_resigned_date) < joiningDate) {
                    throw new Error('Resignation date cannot be before joining date.');
                }
            }

            if (form.employee_status === 'Terminated') {
                if (!form.employee_termination_date) {
                    throw new Error('Termination date is required when status is Terminated.');
                }
                if (joiningDate && new Date(form.employee_termination_date) < joiningDate) {
                    throw new Error('Termination date cannot be before joining date.');
                }
            }

            if (form.employee_status === 'Retired') {
                if (!form.employee_retired_date) {
                    throw new Error('Retirement date is required when status is Retired.');
                }
                if (joiningDate && new Date(form.employee_retired_date) < joiningDate) {
                    throw new Error('Retirement date cannot be before joining date.');
                }
            }

            if (form.employee_status === 'Inactive') {
                if (!form.employee_inactive_date) {
                    throw new Error('Inactive date is required when status is Inactive.');
                }
                if (joiningDate && new Date(form.employee_inactive_date) < joiningDate) {
                    throw new Error('Inactive date cannot be before joining date.');
                }
            }

            const basicData = {
                employee_id: employee.employee_id,
                employee_first_name: form.employee_first_name,
                employee_middle_name: form.employee_middle_name || '',
                employee_last_name: form.employee_last_name || '',
                employee_company: form.employee_company || '',
                employee_department: form.employee_department || '',
                employee_designation: form.employee_designation || '',
                employee_appointment_location: form.employee_appointment_location || '',
                employee_working_location: form.employee_working_location || '',
                employee_salary_location: form.employee_salary_location || '',
                employee_status: form.employee_status,
                employee_hiring_date: form.employee_hiring_date || null,
                employee_joining_date: form.employee_joining_date || null,
                employee_resigned_date: form.employee_status === 'Resigned' ? form.employee_resigned_date || null : null,
                employee_termination_date: form.employee_status === 'Terminated' ? form.employee_termination_date || null : null,
                employee_retired_date: form.employee_status === 'Retired' ? form.employee_retired_date || null : null,
                employee_inactive_date: form.employee_status === 'Inactive' ? form.employee_inactive_date || null : null
            };

            await updateEmployee(employee.employee_id, basicData, null);
            showToast('Employment details updated successfully', 'success');
            setIsEditing(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving employment details:', err);
            showToast(err.message || 'Failed to save employment details.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const getCompanyName = () => {
        if (employee.employee_company_name) return employee.employee_company_name;
        const c = companies.find(comp => comp.id?.toString() === employee.employee_company?.toString());
        return c ? c.name : 'Not Assigned';
    };

    const getDepartmentName = () => {
        if (employee.employee_department_name) return employee.employee_department_name;
        const d = departments.find(dept => dept.id?.toString() === employee.employee_department?.toString());
        return d ? d.name : 'Not Assigned';
    };

    const getDesignationName = () => {
        if (employee.employee_designation_name) return employee.employee_designation_name;
        const d = designations.find(desg => desg.id?.toString() === employee.employee_designation?.toString());
        return d ? d.title : 'Not Assigned';
    };

    const getAppointmentLocationName = () => {
        if (employee.employee_appointment_location_name) return employee.employee_appointment_location_name;
        if (!employee.employee_appointment_location) return 'Not Assigned';
        const l = locations.find(loc => loc.id?.toString() === employee.employee_appointment_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getWorkingLocationName = () => {
        if (employee.employee_working_location_name) return employee.employee_working_location_name;
        if (!employee.employee_working_location) return 'Not Assigned';
        const l = locations.find(loc => loc.id?.toString() === employee.employee_working_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getSalaryLocationName = () => {
        if (employee.employee_salary_location_name) return employee.employee_salary_location_name;
        if (!employee.employee_salary_location) return 'Not Assigned';
        const l = locations.find(loc => loc.id?.toString() === employee.employee_salary_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getLocationName = (id, defaultName) => {
        if (defaultName) return defaultName;
        if (!id) return 'Not Assigned';
        const l = locations.find(loc => loc.id?.toString() === id.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getFullName = () => {
        return [employee.employee_first_name, employee.employee_middle_name, employee.employee_last_name].filter(Boolean).join(' ');
    };

    const getStatusBadgeClass = (status) => {
        switch (status) {
            case 'Active':
                return 'bg-success bg-opacity-10 text-success border border-success border-opacity-25';
            case 'Inactive':
                return 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25';
            case 'On Leave':
                return 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25';
            case 'Resigned':
                return 'bg-info bg-opacity-10 text-info border border-info border-opacity-25';
            case 'Terminated':
                return 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25';
            case 'Retired':
                return 'bg-dark bg-opacity-10 text-body border border-dark border-opacity-25';
            default:
                return 'bg-body-tertiary text-body border';
        }
    };

    return (
        <Form onSubmit={handleSave}>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Employment Details
                </h5>
                <CardEditActions
                    isEditing={isEditing}
                    onEdit={handleStartEdit}
                    onCancel={() => setIsEditing(false)}
                    submitting={submitting}
                    canUpdate={uiPermissions.canUpdate}
                    editLabel="Edit Employment Details"
                    saveType="submit"
                />
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditing ? (
                <Row className="gy-3">
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">First Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter first name"
                                value={form.employee_first_name}
                                onChange={(e) => setForm(p => ({ ...p, employee_first_name: e.target.value }))}
                                disabled={submitting}
                                required
                            />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Middle Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter middle name"
                                value={form.employee_middle_name}
                                onChange={(e) => setForm(p => ({ ...p, employee_middle_name: e.target.value }))}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Last Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter last name"
                                value={form.employee_last_name}
                                onChange={(e) => setForm(p => ({ ...p, employee_last_name: e.target.value }))}
                                disabled={submitting}
                                required
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Employee Status</Form.Label>
                            <UniversalSearchableDropdown
                                options={[
                                    { value: 'Active', label: 'Active' },
                                    { value: 'Inactive', label: 'Inactive' },
                                    { value: 'On Leave', label: 'On Leave' },
                                    { value: 'Resigned', label: 'Resigned' },
                                    { value: 'Terminated', label: 'Terminated' },
                                    { value: 'Retired', label: 'Retired' }
                                ]}
                                value={form.employee_status}
                                onChange={(e) => setForm(p => ({ ...p, employee_status: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Status"
                                isClearable={false}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>

                    {form.employee_status === 'Resigned' && (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-body fs-13 text-danger">Resigned Date *</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_resigned_date"
                                    value={form.employee_resigned_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_resigned_date: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    {form.employee_status === 'Terminated' && (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-body fs-13 text-danger">Termination Date *</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_termination_date"
                                    value={form.employee_termination_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_termination_date: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    {form.employee_status === 'Retired' && (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-body fs-13 text-danger">Retired Date *</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_retired_date"
                                    value={form.employee_retired_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_retired_date: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    {form.employee_status === 'Inactive' && (
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-body fs-13 text-danger">Inactive Date *</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_inactive_date"
                                    value={form.employee_inactive_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_inactive_date: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    )}

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Company</Form.Label>
                            <UniversalSearchableDropdown
                                options={companies.map(c => ({ value: c.id?.toString(), label: c.name }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_company}
                                onChange={(e) => setForm(p => ({
                                    ...p,
                                    employee_company: e.target.value,
                                    employee_department: '',
                                    employee_designation: '',
                                    employee_appointment_location: '',
                                    employee_working_location: '',
                                    employee_salary_location: ''
                                }))}
                                placeholder="Select Company"
                                name="employee_company"
                                isClearable={false}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Department</Form.Label>
                            <UniversalSearchableDropdown
                                options={departments.map(d => ({ value: d.id?.toString(), label: d.name }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_department}
                                onChange={(e) => setForm(p => ({ ...p, employee_department: e.target.value }))}
                                placeholder={form.employee_working_location ? "Select Department" : "Select working location first"}
                                name="employee_department"
                                isClearable={false}
                                disabled={!form.employee_working_location || submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Designation</Form.Label>
                            <UniversalSearchableDropdown
                                options={designations.map(d => ({ value: d.id?.toString(), label: d.title }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_designation}
                                onChange={(e) => setForm(p => ({ ...p, employee_designation: e.target.value }))}
                                placeholder={form.employee_company ? "Select Designation" : "Select company first"}
                                name="employee_designation"
                                isClearable={false}
                                disabled={!form.employee_company || submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Appointment Location</Form.Label>
                            <UniversalSearchableDropdown
                                options={locations.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_appointment_location}
                                onChange={(e) => setForm(p => ({ ...p, employee_appointment_location: e.target.value }))}
                                placeholder={form.employee_company ? "Select Location" : "Select company first"}
                                name="employee_appointment_location"
                                isClearable={false}
                                disabled={!form.employee_company || submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Working Location</Form.Label>
                            <UniversalSearchableDropdown
                                options={locations.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_working_location}
                                onChange={(e) => setForm(p => ({ ...p, employee_working_location: e.target.value, employee_department: '' }))}
                                placeholder={form.employee_company ? "Select Location" : "Select company first"}
                                name="employee_working_location"
                                isClearable={false}
                                disabled={!form.employee_company || submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Salary Location</Form.Label>
                            <UniversalSearchableDropdown
                                options={locations.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                valueKey="value"
                                labelKey="label"
                                value={form.employee_salary_location}
                                onChange={(e) => setForm(p => ({ ...p, employee_salary_location: e.target.value }))}
                                placeholder={form.employee_company ? "Select Location" : "Select company first"}
                                name="employee_salary_location"
                                isClearable={false}
                                disabled={!form.employee_company || submitting}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Hiring Date</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="employee_hiring_date"
                                value={form.employee_hiring_date}
                                onChange={(e) => setForm(p => ({ ...p, employee_hiring_date: e.target.value }))}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Joining Date</Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="employee_joining_date"
                                value={form.employee_joining_date}
                                onChange={(e) => setForm(p => ({ ...p, employee_joining_date: e.target.value }))}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            ) : (
                <Row className="gy-3">
                    <DetailsField label="Full Name" value={getFullName()} lg={6} />
                    <DetailsField label="Employee ID" value={employee.employee_id} lg={6} />
                    <DetailsField label="Employment Status" lg={6}>
                        <StatusBadge value={employee.employee_status} />
                    </DetailsField>
                    <DetailsField label="Company" value={getCompanyName()} lg={6} />
                    <DetailsField label="Department" value={getDepartmentName()} lg={6} />
                    <DetailsField label="Designation" value={getDesignationName()} lg={6} />
                    <DetailsField label="Appointment Location" value={getAppointmentLocationName()} lg={6} />
                    <DetailsField label="Working Location" value={getWorkingLocationName()} lg={6} />
                    <DetailsField label="Salary Location" value={getSalaryLocationName()} lg={6} />
                    <DetailsField label="Hiring Date" value={formatDate(employee.employee_hiring_date)} lg={6} />
                    <DetailsField label="Joining Date" value={formatDate(employee.employee_joining_date)} lg={6} />
                    {employee.employee_status === 'Resigned' && (
                        <DetailsField label="Resigned Date" value={formatDate(employee.employee_resigned_date)} lg={6} />
                    )}
                    {employee.employee_status === 'Terminated' && (
                        <DetailsField label="Termination Date" value={formatDate(employee.employee_termination_date)} lg={6} />
                    )}
                    {employee.employee_status === 'Retired' && (
                        <DetailsField label="Retired Date" value={formatDate(employee.employee_retired_date)} lg={6} />
                    )}
                    {employee.employee_status === 'Inactive' && (
                        <DetailsField label="Inactive Date" value={formatDate(employee.employee_inactive_date)} lg={6} />
                    )}
                </Row>
            )}
        </Form>
    );
};

export default EmploymentInfoTab;
