'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { updateEmployee } from '@/helpers/employeeData';
import { DetailsField } from '@/components/details/DetailsCard';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const BasicInfoTab = ({
    employee,
    onRefresh,
    uiPermissions: parentPermissions = {}
}) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-personal-information': ['view', 'update', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-personal-information', 'view'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-personal-information', 'update'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-personal-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-personal-information', 'audit-view-model')
    };
    const [isEditing, setIsEditing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState('');
    const [personalUtils, setPersonalUtils] = useState(null);
    const [loadingUtils, setLoadingUtils] = useState(false);
    const [hasFetchedUtils, setHasFetchedUtils] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    // Form states
    const [basicForm, setBasicForm] = useState({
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
        employee_retired_date: ''
    });

    const [personalForm, setPersonalForm] = useState({
        employee_gender: 'male',
        employee_date_of_birth: '',
        employee_fathers_name: '',
        employee_mothers_name: '',
        employee_religion: 'Islam',
        employee_marital_status: 'Single',
        employee_spouse_name: '',
        employee_blood_group: ''
    });

    // Lookup data states
    const [companiesList, setCompaniesList] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [designationsList, setDesignationsList] = useState([]);
    const [locationsList, setLocationsList] = useState([]);
    const [loadingBasicUtils, setLoadingBasicUtils] = useState(false);

    // Reset hasFetchedUtils when editing is toggled off
    useEffect(() => {
        if (!isEditing) {
            setHasFetchedUtils(false);
        }
    }, [isEditing]);

    // Fetch companies list (static) once when editing starts
    useEffect(() => {
        if (isEditing && !hasFetchedUtils && !loadingBasicUtils) {
            (async () => {
                setLoadingBasicUtils(true);
                try {
                    const utils = await employeeApi.getUtils({ static: 'true' });
                    setCompaniesList(utils.companies || []);
                    setHasFetchedUtils(true);
                } catch (err) {
                    console.error('[BasicInfoTab] Failed to fetch companies:', err);
                    setHasFetchedUtils(true);
                } finally {
                    setLoadingBasicUtils(false);
                }
            })();
        }
    }, [isEditing, hasFetchedUtils, loadingBasicUtils]);

    // Fetch filtered locations based on selected company
    useEffect(() => {
        if (!isEditing || !basicForm.employee_company) {
            setLocationsList([]);
            return;
        }
        employeeApi.getUtils({ location: 'true', company_id: basicForm.employee_company })
            .then(res => {
                const list = res?.locations?.results || res?.locations || [];
                setLocationsList(list);
            })
            .catch(err => console.error('[BasicInfoTab] Failed to fetch locations:', err));
    }, [isEditing, basicForm.employee_company]);

    // Fetch filtered designations based on selected company
    useEffect(() => {
        if (!isEditing || !basicForm.employee_company) {
            setDesignationsList([]);
            return;
        }
        employeeApi.getUtils({ designation: 'true', company_id: basicForm.employee_company })
            .then(res => {
                const list = res?.designations?.results || res?.designations || [];
                setDesignationsList(list);
            })
            .catch(err => console.error('[BasicInfoTab] Failed to fetch designations:', err));
    }, [isEditing, basicForm.employee_company]);

    // Fetch filtered departments based on selected company & working location
    useEffect(() => {
        if (!isEditing || !basicForm.employee_company) {
            setDepartmentsList([]);
            return;
        }
        const params = { department: 'true', company_id: basicForm.employee_company };
        if (basicForm.employee_working_location) {
            params.location_id = basicForm.employee_working_location;
        }
        employeeApi.getUtils(params)
            .then(res => {
                const list = res?.departments?.results || res?.departments || [];
                setDepartmentsList(list);
            })
            .catch(err => console.error('[BasicInfoTab] Failed to fetch departments:', err));
    }, [isEditing, basicForm.employee_company, basicForm.employee_working_location]);

    // Track previous company to detect changes and reset dependent fields
    const prevCompanyRef = useRef(null);
    useEffect(() => {
        if (isEditing) {
            if (prevCompanyRef.current !== null && prevCompanyRef.current !== basicForm.employee_company) {
                setBasicForm(p => ({
                    ...p,
                    employee_department: '',
                    employee_designation: '',
                    employee_appointment_location: '',
                    employee_working_location: '',
                    employee_salary_location: ''
                }));
            }
            prevCompanyRef.current = basicForm.employee_company;
        } else {
            prevCompanyRef.current = null;
        }
    }, [isEditing, basicForm.employee_company]);

    // Load static utils (religions, blood groups, genders, marital statuses)
    useEffect(() => {
        if (isEditing && !personalUtils && !loadingUtils) {
            (async () => {
                setLoadingUtils(true);
                try {
                    const data = await employeeDetailAPI.getPersonalDetailsUtils();
                    setPersonalUtils(data || {});
                } catch (err) {
                    console.error('[BasicInfoTab] Failed to fetch utils:', err);
                } finally {
                    setLoadingUtils(false);
                }
            })();
        }
    }, [isEditing, personalUtils, loadingUtils]);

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
        // Initialize basic form
        setBasicForm({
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
            employee_retired_date: formatDateForInput(employee.employee_retired_date)
        });

        // Initialize personal form
        const info = employee.personal_information || {};
        setPersonalForm({
            employee_gender: info.employee_gender || 'male',
            employee_date_of_birth: formatDateForInput(info.employee_date_of_birth),
            employee_fathers_name: info.employee_fathers_name || '',
            employee_mothers_name: info.employee_mothers_name || '',
            employee_religion: info.employee_religion || 'Islam',
            employee_marital_status: info.employee_marital_status || 'Single',
            employee_spouse_name: info.employee_spouse_name || '',
            employee_blood_group: info.employee_blood_group || ''
        });

        setError('');
        setIsEditing(true);
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmitting(true);
        setError('');

        try {
            // Validations
            if (!basicForm.employee_first_name.trim()) {
                throw new Error('First Name is required.');
            }
            if (!basicForm.employee_last_name.trim()) {
                throw new Error('Last Name is required.');
            }

            const hiringDate = basicForm.employee_hiring_date ? new Date(basicForm.employee_hiring_date) : null;
            const joiningDate = basicForm.employee_joining_date ? new Date(basicForm.employee_joining_date) : null;

            if (hiringDate && joiningDate && joiningDate < hiringDate) {
                throw new Error('Joining date cannot be before hiring date.');
            }

            if (basicForm.employee_status === 'Resigned') {
                if (!basicForm.employee_resigned_date) {
                    throw new Error('Resigned date is required when status is Resigned.');
                }
                if (joiningDate && new Date(basicForm.employee_resigned_date) < joiningDate) {
                    throw new Error('Resignation date cannot be before joining date.');
                }
            }

            if (basicForm.employee_status === 'Terminated') {
                if (!basicForm.employee_termination_date) {
                    throw new Error('Termination date is required when status is Terminated.');
                }
                if (joiningDate && new Date(basicForm.employee_termination_date) < joiningDate) {
                    throw new Error('Termination date cannot be before joining date.');
                }
            }

            if (basicForm.employee_status === 'Retired') {
                if (!basicForm.employee_retired_date) {
                    throw new Error('Retirement date is required when status is Retired.');
                }
                if (joiningDate && new Date(basicForm.employee_retired_date) < joiningDate) {
                    throw new Error('Retirement date cannot be before joining date.');
                }
            }

            // Personal Validation
            if (personalForm.employee_marital_status === 'Married' && !personalForm.employee_spouse_name?.trim()) {
                throw new Error('Spouse name is required when marital status is Married.');
            }

            // Construct payload for Basic Info Update
            const basicData = {
                employee_id: employee.employee_id,
                employee_first_name: basicForm.employee_first_name,
                employee_middle_name: basicForm.employee_middle_name || '',
                employee_last_name: basicForm.employee_last_name || '',
                employee_company: basicForm.employee_company || '',
                employee_department: basicForm.employee_department || '',
                employee_designation: basicForm.employee_designation || '',
                employee_appointment_location: basicForm.employee_appointment_location || '',
                employee_working_location: basicForm.employee_working_location || '',
                employee_salary_location: basicForm.employee_salary_location || '',
                employee_status: basicForm.employee_status,
                employee_hiring_date: basicForm.employee_hiring_date || null,
                employee_joining_date: basicForm.employee_joining_date || null,
                employee_resigned_date: basicForm.employee_status === 'Resigned' ? basicForm.employee_resigned_date || null : null,
                employee_termination_date: basicForm.employee_status === 'Terminated' ? basicForm.employee_termination_date || null : null,
                employee_retired_date: basicForm.employee_status === 'Retired' ? basicForm.employee_retired_date || null : null
            };

            // Call basic update API
            await updateEmployee(employee.employee_id, basicData, null);

            // Construct payload for Personal Info
            const personalData = {
                employee_gender: personalForm.employee_gender,
                employee_date_of_birth: personalForm.employee_date_of_birth || null,
                employee_fathers_name: personalForm.employee_fathers_name,
                employee_mothers_name: personalForm.employee_mothers_name,
                employee_religion: personalForm.employee_religion,
                employee_marital_status: personalForm.employee_marital_status,
                employee_spouse_name: personalForm.employee_marital_status === 'Married' ? personalForm.employee_spouse_name : '',
                employee_blood_group: personalForm.employee_blood_group
            };

            // Call personal API (create or update)
            const hasPersonalInfo = !!employee.personal_information;
            if (hasPersonalInfo) {
                await employeeDetailAPI.updatePersonalDetails(employee.employee_id, personalData);
            } else {
                personalData.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createPersonalDetails(personalData);
            }

            showToast('Basic & Personal details updated successfully', 'success');
            setIsEditing(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving details:', err);
            showToast(err.message || 'Failed to save details.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    const getOptions = (list) => {
        if (!list) return [];
        if (Array.isArray(list)) return list.map(item => ({ value: item, label: item }));
        return Object.entries(list).map(([key, val]) => ({
            value: key,
            label: val
        }));
    };

    const getCompanyName = () => {
        if (employee.employee_company_name) return employee.employee_company_name;
        const c = companiesList.find(comp => comp.id?.toString() === employee.employee_company?.toString());
        return c ? c.name : 'Not Assigned';
    };

    const getDepartmentName = () => {
        if (employee.employee_department_name) return employee.employee_department_name;
        const d = departmentsList.find(dept => dept.id?.toString() === employee.employee_department?.toString());
        return d ? d.name : 'Not Assigned';
    };

    const getDesignationName = () => {
        if (employee.employee_designation_name) return employee.employee_designation_name;
        const d = designationsList.find(desg => desg.id?.toString() === employee.employee_designation?.toString());
        return d ? d.title : 'Not Assigned';
    };

    const getLocationName = (id) => {
        if (!id) return 'Not Assigned';
        const l = locationsList.find(loc => loc.id?.toString() === id.toString());
        return l ? `${l.name} - ${l.location_type || ''}` : 'Not Assigned';
    };

    const {
        gender_choice_list = {},
        marital_choice = {},
        religion_choice = {},
        blood_group_choice = {}
    } = personalUtils || {};

    const genderOptions = getOptions(gender_choice_list);
    const maritalOptions = getOptions(marital_choice);
    const religionOptions = getOptions(religion_choice);
    const bloodGroupOptions = getOptions(blood_group_choice);

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view personal information.
            </Alert>
        );
    }

    return (
        <Form onSubmit={handleSave}>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Basic & Personal Information
                </h5>
                <div className="d-flex gap-2 align-items-center">
                    {!isEditing && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Personal Information History"
                            type="button"
                        />
                    )}
                    {!isEditing && uiPermissions.canAuditViewModel && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowModelHistoryModal(true)}
                            label="Audit History"
                            type="button"
                        />
                    )}
                    {isEditing ? (
                        <div className="d-flex gap-2">
                            <AppButton
                                variant="light"
                                size="xs"
                                onClick={() => setIsEditing(false)}
                                disabled={submitting}
                            >
                                Cancel
                            </AppButton>
                            <AppButton
                                variant="primary"
                                size="xs"
                                type="submit"
                                disabled={submitting}
                                loading={submitting}
                                icon="solar:diskette-broken"
                            >
                                Save
                            </AppButton>
                        </div>
                    ) : (
                        uiPermissions.canUpdate && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleStartEdit}
                                icon="solar:pen-2-broken"
                                type="button"
                            >
                                Edit Info
                            </AppButton>
                        )
                    )}
                </div>
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditing ? (
                <div className="w-100">
                    <h6 className="text-primary fw-bold mb-3 fs-13">Employment Information</h6>
                    <Row className="gy-3 mb-4">
                        {/* Row 1: Name Fields */}
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">First Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter first name"
                                    value={basicForm.employee_first_name}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_first_name: e.target.value }))}
                                    disabled={submitting}
                                    required
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Middle Name</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter middle name"
                                    value={basicForm.employee_middle_name}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_middle_name: e.target.value }))}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Last Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter last name"
                                    value={basicForm.employee_last_name}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_last_name: e.target.value }))}
                                    disabled={submitting}
                                    required
                                />
                            </Form.Group>
                        </Col>

                        {/* Row 2: Company, Department, Designation */}
                        <Col md={4}>
                            <CompanyFilter
                                options={companiesList.map(c => ({ value: c.id?.toString(), label: c.name }))}
                                value={basicForm.employee_company}
                                onChange={(e) => setBasicForm(p => ({ ...p, employee_company: e.target.value }))}
                                disabled={submitting}
                                required={false}
                                isClearable={true}
                                label="Company"
                                placeholder="Select Company"
                                className="w-100"
                            />
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Department</Form.Label>
                                <UniversalSearchableDropdown
                                    options={departmentsList.map(d => ({ value: d.id?.toString(), label: d.name }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={basicForm.employee_department}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_department: e.target.value }))}
                                    placeholder="Select Department"
                                    name="employee_department"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Designation</Form.Label>
                                <UniversalSearchableDropdown
                                    options={designationsList.map(d => ({ value: d.id?.toString(), label: d.title }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={basicForm.employee_designation}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_designation: e.target.value }))}
                                    placeholder="Select Designation"
                                    name="employee_designation"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        {/* Row 3: Appointment, Working, Salary Locations */}
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Appointment Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={locationsList.map(l => ({ value: l.id?.toString(), label: `${l.name} - ${l.location_type || ''}` }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={basicForm.employee_appointment_location}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_appointment_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_appointment_location"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Working Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={locationsList.map(l => ({ value: l.id?.toString(), label: `${l.name} - ${l.location_type || ''}` }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={basicForm.employee_working_location}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_working_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_working_location"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Salary Location</Form.Label>
                                <UniversalSearchableDropdown
                                    options={locationsList.map(l => ({ value: l.id?.toString(), label: `${l.name} - ${l.location_type || ''}` }))}
                                    valueKey="value"
                                    labelKey="label"
                                    value={basicForm.employee_salary_location}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_salary_location: e.target.value }))}
                                    placeholder="Select Location"
                                    name="employee_salary_location"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        {/* Row 4: Status and Status Date */}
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
                                    value={basicForm.employee_status}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_status: e.target.value }))}
                                    valueKey="value"
                                    labelKey="label"
                                    placeholder="Select Status"
                                    isClearable={false}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        {basicForm.employee_status === 'Resigned' && (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Resigned Date *</Form.Label>
                                    <UniversalDatePicker
                                        value={basicForm.employee_resigned_date}
                                        onChange={(e) => setBasicForm(p => ({ ...p, employee_resigned_date: e.target.value }))}
                                        required
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {basicForm.employee_status === 'Terminated' && (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Termination Date *</Form.Label>
                                    <UniversalDatePicker
                                        value={basicForm.employee_termination_date}
                                        onChange={(e) => setBasicForm(p => ({ ...p, employee_termination_date: e.target.value }))}
                                        required
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {basicForm.employee_status === 'Retired' && (
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13 text-danger">Retired Date *</Form.Label>
                                    <UniversalDatePicker
                                        value={basicForm.employee_retired_date}
                                        onChange={(e) => setBasicForm(p => ({ ...p, employee_retired_date: e.target.value }))}
                                        required
                                        disabled={submitting}
                                    />
                                </Form.Group>
                            </Col>
                        )}

                        {/* Row 5: Hiring & Joining Dates */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Hiring Date</Form.Label>
                                <UniversalDatePicker
                                    value={basicForm.employee_hiring_date}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_hiring_date: e.target.value }))}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Joining Date</Form.Label>
                                <UniversalDatePicker
                                    value={basicForm.employee_joining_date}
                                    onChange={(e) => setBasicForm(p => ({ ...p, employee_joining_date: e.target.value }))}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    </Row>

                    <h6 className="text-primary fw-bold mb-3 fs-13">Personal Information</h6>
                    <Row className="gy-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Gender *</Form.Label>
                                <UniversalSearchableDropdown
                                    options={genderOptions}
                                    valueKey="value"
                                    labelKey="label"
                                    value={personalForm.employee_gender}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_gender: e.target.value }))}
                                    placeholder="Select Gender"
                                    name="employee_gender"
                                    isClearable={false}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Date of Birth *</Form.Label>
                                <UniversalDatePicker
                                    value={personalForm.employee_date_of_birth}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_date_of_birth: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Father&apos;s Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Father's Name"
                                    value={personalForm.employee_fathers_name}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_fathers_name: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Mother&apos;s Name *</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Mother's Name"
                                    value={personalForm.employee_mothers_name}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_mothers_name: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Religion *</Form.Label>
                                <UniversalSearchableDropdown
                                    options={religionOptions}
                                    valueKey="value"
                                    labelKey="label"
                                    value={personalForm.employee_religion}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_religion: e.target.value }))}
                                    placeholder="Select Religion"
                                    name="employee_religion"
                                    isClearable={false}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Marital Status *</Form.Label>
                                <UniversalSearchableDropdown
                                    options={maritalOptions}
                                    valueKey="value"
                                    labelKey="label"
                                    value={personalForm.employee_marital_status}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_marital_status: e.target.value }))}
                                    placeholder="Select Marital Status"
                                    name="employee_marital_status"
                                    isClearable={false}
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Spouse Name {personalForm.employee_marital_status === 'Married' && '*'}</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Enter Spouse Name"
                                    value={personalForm.employee_spouse_name}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_spouse_name: e.target.value }))}
                                    required={personalForm.employee_marital_status === 'Married'}
                                    disabled={personalForm.employee_marital_status !== 'Married' || submitting}
                                />
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label className="fw-semibold text-dark fs-13">Blood Group</Form.Label>
                                <UniversalSearchableDropdown
                                    options={bloodGroupOptions}
                                    valueKey="value"
                                    labelKey="label"
                                    value={personalForm.employee_blood_group}
                                    onChange={(e) => setPersonalForm(prev => ({ ...prev, employee_blood_group: e.target.value }))}
                                    placeholder="Select Blood Group"
                                    name="employee_blood_group"
                                    disabled={submitting}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </div>
            ) : (
                <div className="w-100">
                    <div className="d-flex flex-column gap-3">

                        {/* ── Employment Details ── */}
                        <div style={{
                            borderRadius: '14px',
                            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                            borderLeft: '4px solid #1e3a8a',
                            background: isDark ? '#1a2236' : '#ffffff',
                            overflow: 'hidden',
                            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(30,58,138,0.06)'
                        }}>
                            {/* Section header */}
                            <div style={{
                                padding: '12px 18px',
                                background: isDark
                                    ? 'linear-gradient(90deg, #1e293b 0%, #172033 100%)'
                                    : 'linear-gradient(90deg, #f0f4ff 0%, #f8faff 100%)',
                                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                                display: 'flex', alignItems: 'center', gap: 10
                            }}>
                                <div style={{
                                    width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                                    background: 'linear-gradient(135deg, #1e3a8a, #3b5bdb)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <IconifyIcon icon="solar:case-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                                </div>
                                <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#93c5fd' : '#1e3a8a', letterSpacing: '-0.1px' }}>
                                    Employment Details
                                </span>
                            </div>
                            {/* Fields grid */}
                            <div style={{
                                padding: '16px 18px',
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                                gap: '16px 20px'
                            }}>
                                {[
                                    { label: 'Employee ID', value: employee.employee_id, mono: true },
                                    { label: 'Employment Status', custom: (
                                        <span style={{
                                            display: 'inline-flex', alignItems: 'center', gap: 5,
                                            fontSize: '0.75rem', fontWeight: 700, padding: '3px 10px',
                                            borderRadius: '20px',
                                            ...(() => {
                                                const s = employee.employee_status;
                                                if (s === 'Active') return { background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0' };
                                                if (s === 'Inactive') return { background: '#f1f5f9', color: '#64748b', border: '1px solid #e2e8f0' };
                                                if (s === 'On Leave') return { background: '#fef9c3', color: '#a16207', border: '1px solid #fde68a' };
                                                if (s === 'Resigned') return { background: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd' };
                                                if (s === 'Terminated') return { background: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' };
                                                return { background: '#f1f5f9', color: '#64748b' };
                                            })()
                                        }}>
                                            <span style={{ width: 5, height: 5, borderRadius: '50%', display: 'inline-block', background: 'currentColor' }} />
                                            {employee.employee_status}
                                        </span>
                                    )},
                                    { label: 'Company', value: getCompanyName() },
                                    { label: 'Department', value: getDepartmentName() },
                                    { label: 'Designation', value: getDesignationName() },
                                    { label: 'Appointment Location', value: getLocationName(employee.employee_appointment_location) },
                                    { label: 'Working Location', value: getLocationName(employee.employee_working_location) },
                                    { label: 'Salary Location', value: getLocationName(employee.employee_salary_location) },
                                    { label: 'Hiring Date', value: formatDate(employee.employee_hiring_date) },
                                    { label: 'Joining Date', value: formatDate(employee.employee_joining_date) },
                                    ...(employee.employee_status === 'Resigned' ? [{ label: 'Resigned Date', value: formatDate(employee.employee_resigned_date) }] : []),
                                    ...(employee.employee_status === 'Terminated' ? [{ label: 'Termination Date', value: formatDate(employee.employee_termination_date) }] : []),
                                    ...(employee.employee_status === 'Retired' ? [{ label: 'Retired Date', value: formatDate(employee.employee_retired_date) }] : []),
                                ].map((f, i) => (
                                    <div key={i}>
                                        <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                            {f.label}
                                        </div>
                                        {f.custom || (
                                            <div style={{
                                                fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b',
                                                fontFamily: f.mono ? 'monospace' : 'inherit'
                                            }}>
                                                {f.value || '—'}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ── Personal Details ── */}
                        <div style={{
                            borderRadius: '14px',
                            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                            borderLeft: '4px solid #7c3aed',
                            background: isDark ? '#1a2236' : '#ffffff',
                            overflow: 'hidden',
                            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(124,58,237,0.06)'
                        }}>
                            {/* Section header */}
                            <div style={{
                                padding: '12px 18px',
                                background: isDark
                                    ? 'linear-gradient(90deg, #231b3d 0%, #1a2236 100%)'
                                    : 'linear-gradient(90deg, #faf5ff 0%, #f8faff 100%)',
                                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                                display: 'flex', alignItems: 'center', gap: 10
                            }}>
                                <div style={{
                                    width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                                    background: 'linear-gradient(135deg, #7c3aed, #9333ea)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}>
                                    <IconifyIcon icon="solar:user-circle-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                                </div>
                                <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#c4b5fd' : '#6d28d9', letterSpacing: '-0.1px' }}>
                                    Personal Details
                                </span>
                            </div>
                            {/* Fields */}
                            {employee.personal_information ? (
                                <div style={{
                                    padding: '16px 18px',
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                                    gap: '16px 20px'
                                }}>
                                    {[
                                        { label: 'Gender', value: employee.personal_information.employee_gender_display || employee.personal_information.employee_gender },
                                        { label: 'Date of Birth', value: employee.personal_information.employee_date_of_birth ? formatDate(employee.personal_information.employee_date_of_birth) : '—' },
                                        { label: "Father's Name", value: employee.personal_information.employee_fathers_name },
                                        { label: "Mother's Name", value: employee.personal_information.employee_mothers_name },
                                        { label: 'Marital Status', value: employee.personal_information.employee_marital_status_display || employee.personal_information.employee_marital_status },
                                        { label: 'Spouse Name', value: employee.personal_information.employee_marital_status === 'Married' ? employee.personal_information.employee_spouse_name : 'Not Applicable' },
                                        { label: 'Religion', value: employee.personal_information.employee_religion_display || employee.personal_information.employee_religion },
                                    ].map((f, i) => (
                                        <div key={i}>
                                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                                {f.label}
                                            </div>
                                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                                {f.value || '—'}
                                            </div>
                                        </div>
                                    ))}
                                    {/* Blood Group special badge */}
                                    <div>
                                        <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                            Blood Group
                                        </div>
                                        {employee.personal_information.employee_blood_group ? (
                                            <span style={{
                                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                                minWidth: 36, padding: '2px 10px', borderRadius: '6px',
                                                background: '#fee2e2', color: '#dc2626',
                                                border: '1px solid #fecaca',
                                                fontSize: '0.78rem', fontWeight: 800
                                            }}>
                                                {employee.personal_information.employee_blood_group}
                                            </span>
                                        ) : <span style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ padding: '20px 18px' }}>
                                    <Alert variant="info" className="mb-0">
                                        <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                                        Personal information has not been provided for this employee.
                                    </Alert>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {/* Employee Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeApi.getPersonalInfoHistory(employee.employee_id)}
                    modelName="Personal Information"
                />
            )}

            {/* Global Employee History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeApi.getPersonalInfoHistory()}
                    modelName="Employee"
                />
            )}
        </Form>
    );
};

export default BasicInfoTab;
