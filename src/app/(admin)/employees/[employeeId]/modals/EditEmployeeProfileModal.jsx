'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Modal, Form, Alert, Row, Col } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { showToast } from '@/utils/toast';
import { updateEmployee } from '@/helpers/employeeData';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    return dateString.substring(0, 10);
};

const getBasicDataForAPI = (formValues, employeeId) => {
    return {
        employee_id: employeeId,
        employee_first_name: formValues.employee_first_name,
        employee_middle_name: formValues.employee_middle_name || '',
        employee_last_name: formValues.employee_last_name || '',
        employee_company: formValues.employee_company || '',
        employee_department: formValues.employee_department || '',
        employee_designation: formValues.employee_designation || '',
        employee_appointment_location: formValues.employee_appointment_location || '',
        employee_working_location: formValues.employee_working_location || '',
        employee_salary_location: formValues.employee_salary_location || '',
        employee_status: formValues.employee_status,
        employee_hiring_date: formValues.employee_hiring_date || null,
        employee_joining_date: formValues.employee_joining_date || null,
        employee_resigned_date: formValues.employee_status === 'Resigned' ? formValues.employee_resigned_date || null : null,
        employee_termination_date: formValues.employee_status === 'Terminated' ? formValues.employee_termination_date || null : null,
        employee_retired_date: formValues.employee_status === 'Retired' ? formValues.employee_retired_date || null : null,
        employee_inactive_date: formValues.employee_status === 'Inactive' ? formValues.employee_inactive_date || null : null
    };
};

const EditEmployeeProfileModal = ({
    show,
    onHide,
    employee,
    employeeId,
    onRefresh
}) => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const [form, setForm] = useState(() => ({
        employee_first_name: employee?.employee_first_name || '',
        employee_middle_name: employee?.employee_middle_name || '',
        employee_last_name: employee?.employee_last_name || '',
        employee_company: employee?.employee_company != null ? employee.employee_company.toString() : '',
        employee_department: employee?.employee_department != null ? employee.employee_department.toString() : '',
        employee_designation: employee?.employee_designation != null ? employee.employee_designation.toString() : '',
        employee_appointment_location: employee?.employee_appointment_location != null ? employee.employee_appointment_location.toString() : '',
        employee_working_location: employee?.employee_working_location != null ? employee.employee_working_location.toString() : '',
        employee_salary_location: employee?.employee_salary_location != null ? employee.employee_salary_location.toString() : '',
        employee_status: employee?.employee_status || 'Active',
        employee_hiring_date: formatDateForInput(employee?.employee_hiring_date),
        employee_joining_date: formatDateForInput(employee?.employee_joining_date),
        employee_resigned_date: formatDateForInput(employee?.employee_resigned_date),
        employee_termination_date: formatDateForInput(employee?.employee_termination_date),
        employee_retired_date: formatDateForInput(employee?.employee_retired_date),
        employee_inactive_date: formatDateForInput(employee?.employee_inactive_date)
    }));

    useEffect(() => {
        if (employee) {
            setForm({
                employee_first_name: employee.employee_first_name || '',
                employee_middle_name: employee.employee_middle_name || '',
                employee_last_name: employee.employee_last_name || '',
                employee_company: employee.employee_company != null ? employee.employee_company.toString() : '',
                employee_department: employee.employee_department != null ? employee.employee_department.toString() : '',
                employee_designation: employee.employee_designation != null ? employee.employee_designation.toString() : '',
                employee_appointment_location: employee.employee_appointment_location != null ? employee.employee_appointment_location.toString() : '',
                employee_working_location: employee.employee_working_location != null ? employee.employee_working_location.toString() : '',
                employee_salary_location: employee.employee_salary_location != null ? employee.employee_salary_location.toString() : '',
                employee_status: employee.employee_status || 'Active',
                employee_hiring_date: formatDateForInput(employee.employee_hiring_date),
                employee_joining_date: formatDateForInput(employee.employee_joining_date),
                employee_resigned_date: formatDateForInput(employee.employee_resigned_date),
                employee_termination_date: formatDateForInput(employee.employee_termination_date),
                employee_retired_date: formatDateForInput(employee.employee_retired_date),
                employee_inactive_date: formatDateForInput(employee.employee_inactive_date)
            });
            setErrorMsg('');
        }
    }, [show, employee]);

    const {
        options: dropdownOptions,
        hasMoreMap,
        loadingMoreMap,
        handleLoadMore: loadMoreData,
    } = useDependencyDropdowns(
        employeeApi.getUtils,
        {
            company: {
                value: form.employee_company,
                queryParamKey: 'company_id',
                apiKey: 'static',
                responseKey: 'companies',
                valueKey: 'id',
                labelKey: 'name',
            },
            location: {
                dependsOn: 'company',
                apiKey: 'location',
                responseKey: 'locations',
                valueKey: 'id',
                labelKey: 'name',
            },
            designation: {
                dependsOn: 'company',
                apiKey: 'designation',
                responseKey: 'designations',
                valueKey: 'id',
                labelKey: 'title',
            },
            department: {
                dependsOn: 'company',
                optionalDependsOn: 'location',
                apiKey: 'department',
                responseKey: 'departments',
                valueKey: 'id',
                labelKey: 'name',
            }
        },
        { syncUrl: false }
    );

    const companiesList = dropdownOptions.company || [];
    const locationsList = dropdownOptions.location || [];
    const designationsList = dropdownOptions.designation || [];
    const departmentsList = dropdownOptions.department || [];

    // Track previous company to detect user changes and reset dependent fields
    const prevCompanyRef = useRef(form.employee_company);
    useEffect(() => {
        if (show) {
            if (prevCompanyRef.current && prevCompanyRef.current !== form.employee_company) {
                setForm(p => ({
                    ...p,
                    employee_department: '',
                    employee_designation: '',
                    employee_appointment_location: '',
                    employee_working_location: '',
                    employee_salary_location: ''
                }));
            }
            prevCompanyRef.current = form.employee_company;
        } else {
            prevCompanyRef.current = employee?.employee_company != null ? employee.employee_company.toString() : '';
        }
    }, [show, form.employee_company, employee]);

    const getLocationOptions = () => locationsList.map(l => ({
        value: l.id?.toString(),
        label: l.location_type ? `${l.name} - ${l.location_type}` : l.name
    }));

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        // Required field validations
        if (!form.employee_first_name.trim()) {
            setErrorMsg('First Name is required.');
            return;
        }

        // Date logic validation
        if (form.employee_hiring_date && form.employee_joining_date) {
            if (form.employee_joining_date < form.employee_hiring_date) {
                setErrorMsg('Joining date cannot be before hiring date.');
                return;
            }
        }

        const joiningDate = form.employee_joining_date;

        if (form.employee_status === 'Resigned') {
            if (!form.employee_resigned_date) {
                setErrorMsg('Resignation date is required when status is Resigned.');
                return;
            }
            if (joiningDate && form.employee_resigned_date < joiningDate) {
                setErrorMsg('Resignation date cannot be before joining date.');
                return;
            }
        }

        if (form.employee_status === 'Terminated') {
            if (!form.employee_termination_date) {
                setErrorMsg('Termination date is required when status is Terminated.');
                return;
            }
            if (joiningDate && form.employee_termination_date < joiningDate) {
                setErrorMsg('Termination date cannot be before joining date.');
                return;
            }
        }

        if (form.employee_status === 'Retired') {
            if (!form.employee_retired_date) {
                setErrorMsg('Retirement date is required when status is Retired.');
                return;
            }
            if (joiningDate && form.employee_retired_date < joiningDate) {
                setErrorMsg('Retirement date cannot be before joining date.');
                return;
            }
        }

        if (form.employee_status === 'Inactive') {
            if (!form.employee_inactive_date) {
                setErrorMsg('Inactive date is required when status is Inactive.');
                return;
            }
            if (joiningDate && form.employee_inactive_date < joiningDate) {
                setErrorMsg('Inactive date cannot be before joining date.');
                return;
            }
        }

        try {
            setIsSubmitting(true);
            const basicData = getBasicDataForAPI(form, employeeId || employee?.employee_id);

            await updateEmployee(employeeId || employee?.employee_id, basicData, null);
            showToast('Employee profile updated successfully', 'success');
            onHide();

            if (onRefresh) {
                await onRefresh();
            } else {
                window.location.reload();
            }
        } catch (error) {
            console.error('Failed to update employee details:', error);
            setErrorMsg(error.message || 'Failed to update employee. Please check inputs.');
            showToast(error.message || 'Failed to update employee details', 'danger');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal show={show} onHide={() => !isSubmitting && onHide()} size="lg" centered>
            <Modal.Header closeButton={!isSubmitting}>
                <Modal.Title className="fs-16 fw-bold text-dark d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:user-id-broken" className="text-primary" />
                    Edit Employee Profile
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleFormSubmit}>
                <Modal.Body style={{ maxHeight: '75vh', overflowY: 'auto' }}>
                    {errorMsg && (
                        <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                            {errorMsg}
                        </Alert>
                    )}

                    <Row className="gy-3">
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">First Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter first name"
                                    value={form.employee_first_name}
                                    onChange={(e) => setForm(p => ({ ...p, employee_first_name: e.target.value }))}
                                    required
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Middle Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter middle name"
                                    value={form.employee_middle_name}
                                    onChange={(e) => setForm(p => ({ ...p, employee_middle_name: e.target.value }))}
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Last Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter last name"
                                    value={form.employee_last_name}
                                    onChange={(e) => setForm(p => ({ ...p, employee_last_name: e.target.value }))}
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Company</Form.Label>
                                <UniversalSearchableDropdown
                                    options={companiesList.map(c => ({ value: c.id?.toString(), label: c.name }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_company}
                                    onChange={(e) => setForm(p => ({ ...p, employee_company: e.target.value }))}
                                    placeholder="Select Company"
                                    name="employee_company"
                                    disabled={isSubmitting}
                                    hasMore={hasMoreMap.company}
                                    loadingMore={loadingMoreMap.company}
                                    onLoadMore={() => loadMoreData('company')}
                                    initialOption={employee?.employee_company ? {
                                        value: employee.employee_company.toString(),
                                        label: employee.employee_company_name || 'Selected Company'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Department</Form.Label>
                                <UniversalSearchableDropdown
                                    options={departmentsList.map(d => ({ value: d.id?.toString(), label: d.name }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_department}
                                    onChange={(e) => setForm(p => ({ ...p, employee_department: e.target.value }))}
                                    placeholder="Select Department"
                                    name="employee_department"
                                    disabled={isSubmitting}
                                    hasMore={hasMoreMap.department}
                                    loadingMore={loadingMoreMap.department}
                                    onLoadMore={() => loadMoreData('department')}
                                    initialOption={employee?.employee_department ? {
                                        value: employee.employee_department.toString(),
                                        label: employee.employee_department_name || 'Selected Department'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Designation</Form.Label>
                                <UniversalSearchableDropdown
                                    options={designationsList.map(d => ({ value: d.id?.toString(), label: d.title || d.name }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_designation}
                                    onChange={(e) => setForm(p => ({ ...p, employee_designation: e.target.value }))}
                                    placeholder="Select Designation"
                                    name="employee_designation"
                                    disabled={isSubmitting}
                                    hasMore={hasMoreMap.designation}
                                    loadingMore={loadingMoreMap.designation}
                                    onLoadMore={() => loadMoreData('designation')}
                                    initialOption={employee?.employee_designation ? {
                                        value: employee.employee_designation.toString(),
                                        label: employee.employee_designation_name || 'Selected Designation'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Employee Status</Form.Label>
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
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Hiring Date</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_hiring_date"
                                    value={form.employee_hiring_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_hiring_date: e.target.value }))}
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Joining Date</Form.Label>
                                <UniversalDatePicker
                                    type="date"
                                    name="employee_joining_date"
                                    value={form.employee_joining_date}
                                    onChange={(e) => setForm(p => ({ ...p, employee_joining_date: e.target.value }))}
                                    disabled={isSubmitting}
                                />
                            </Form.Group>
                        </Col>

                        {/* Status-dependent dates */}
                        {form.employee_status === 'Resigned' && (
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Resigned Date *</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="employee_resigned_date"
                                        value={form.employee_resigned_date}
                                        onChange={(e) => setForm(p => ({ ...p, employee_resigned_date: e.target.value }))}
                                        required
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {form.employee_status === 'Terminated' && (
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Termination Date *</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="employee_termination_date"
                                        value={form.employee_termination_date}
                                        onChange={(e) => setForm(p => ({ ...p, employee_termination_date: e.target.value }))}
                                        required
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {form.employee_status === 'Retired' && (
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Retired Date *</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="employee_retired_date"
                                        value={form.employee_retired_date}
                                        onChange={(e) => setForm(p => ({ ...p, employee_retired_date: e.target.value }))}
                                        required
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {form.employee_status === 'Inactive' && (
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Inactive Date *</Form.Label>
                                    <UniversalDatePicker
                                        type="date"
                                        name="employee_inactive_date"
                                        value={form.employee_inactive_date}
                                        onChange={(e) => setForm(p => ({ ...p, employee_inactive_date: e.target.value }))}
                                        required
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Appointment Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={getLocationOptions()}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_appointment_location}
                                    onChange={(e) => setForm(p => ({ ...p, employee_appointment_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_appointment_location"
                                    disabled={isSubmitting}
                                    initialOption={employee?.employee_appointment_location ? {
                                        value: employee.employee_appointment_location.toString(),
                                        label: employee.employee_appointment_location_name || 'Selected Location'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Working Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={getLocationOptions()}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_working_location}
                                    onChange={(e) => setForm(p => ({ ...p, employee_working_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_working_location"
                                    disabled={isSubmitting}
                                    initialOption={employee?.employee_working_location ? {
                                        value: employee.employee_working_location.toString(),
                                        label: employee.employee_working_location_name || 'Selected Location'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Salary Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={getLocationOptions()}
                                    valueKey="value"
                                    labelKey="label"
                                    value={form.employee_salary_location}
                                    onChange={(e) => setForm(p => ({ ...p, employee_salary_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_salary_location"
                                    disabled={isSubmitting}
                                    initialOption={employee?.employee_salary_location ? {
                                        value: employee.employee_salary_location.toString(),
                                        label: employee.employee_salary_location_name || 'Selected Location'
                                    } : null}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <AppButton
                        variant="light"
                        onClick={() => !isSubmitting && onHide()}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        disabled={isSubmitting}
                        loading={isSubmitting}
                        icon="solar:diskette-broken"
                    >
                        Save Changes
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default EditEmployeeProfileModal;
