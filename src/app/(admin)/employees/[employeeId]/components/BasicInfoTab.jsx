'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import CardEditActions from '@/components/ui/CardEditActions';
import EmployeeSectionCard, { EmployeeDetailField, EmployeeStatusBadge } from '@/components/details/EmployeeSectionCard';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const BasicInfoTab = ({
    employee,
    onRefresh,
    uiPermissions: parentPermissions = {}
}) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    // Permissions for Employee
    const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
        'employee': ['view', 'update', 'audit-view', 'audit-view-model'],
        'employees': ['view', 'update', 'audit-view', 'audit-view-model']
    });

    const basicPermissions = {
        canView: permissionsLoading ? true : (hasPermission('employee', 'view') || hasPermission('employees', 'view') || parentPermissions?.canView !== false),
        canUpdate: permissionsLoading ? false : (hasPermission('employee', 'update') || hasPermission('employees', 'update') || parentPermissions?.canUpdate),
        canAuditView: permissionsLoading ? false : (hasPermission('employee', 'audit-view') || hasPermission('employees', 'audit-view') || parentPermissions?.canAuditView),
        canAuditViewModel: permissionsLoading ? false : (hasPermission('employee', 'audit-view-model') || hasPermission('employees', 'audit-view-model') || parentPermissions?.canAuditViewModel)
    };

    const personalPermissions = {
        canView: permissionsLoading ? true : (hasPermission('employee', 'view') || hasPermission('employees', 'view') || parentPermissions?.canView !== false),
        canUpdate: permissionsLoading ? false : (hasPermission('employee', 'update') || hasPermission('employees', 'update') || parentPermissions?.canUpdate),
        canAuditView: permissionsLoading ? false : (hasPermission('employee', 'audit-view') || hasPermission('employees', 'audit-view') || parentPermissions?.canAuditView),
        canAuditViewModel: permissionsLoading ? false : (hasPermission('employee', 'audit-view-model') || hasPermission('employees', 'audit-view-model') || parentPermissions?.canAuditViewModel)
    };

    // Separate editing and submitting states
    const [isEditingBasic, setIsEditingBasic] = useState(false);
    const [submittingBasic, setSubmittingBasic] = useState(false);

    const [isEditingPersonal, setIsEditingPersonal] = useState(false);
    const [submittingPersonal, setSubmittingPersonal] = useState(false);

    // Separate history modal states
    const [showBasicRecordHistoryModal, setShowBasicRecordHistoryModal] = useState(false);
    const [showBasicModelHistoryModal, setShowBasicModelHistoryModal] = useState(false);
    const [showPersonalRecordHistoryModal, setShowPersonalRecordHistoryModal] = useState(false);
    const [showPersonalModelHistoryModal, setShowPersonalModelHistoryModal] = useState(false);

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
        employee_retired_date: '',
        employee_inactive_date: ''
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

    // Lookup data states for Basic Info
    const [companiesList, setCompaniesList] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [designationsList, setDesignationsList] = useState([]);
    const [locationsList, setLocationsList] = useState([]);
    const [loadingBasicUtils, setLoadingBasicUtils] = useState(false);
    const [hasFetchedBasicUtils, setHasFetchedBasicUtils] = useState(false);

    // Lookup data states for Personal Info
    const [personalUtils, setPersonalUtils] = useState(null);
    const [loadingPersonalUtils, setLoadingPersonalUtils] = useState(false);

    // Reset hasFetchedBasicUtils when editing is toggled off
    useEffect(() => {
        if (!isEditingBasic) {
            setHasFetchedBasicUtils(false);
        }
    }, [isEditingBasic]);

    // Fetch companies list (static) once when editing basic starts
    useEffect(() => {
        if (isEditingBasic && !hasFetchedBasicUtils && !loadingBasicUtils) {
            (async () => {
                setLoadingBasicUtils(true);
                try {
                    const utils = await employeeApi.getUtils({ static: 'true' });
                    setCompaniesList(utils.companies || []);
                    setHasFetchedBasicUtils(true);
                } catch (err) {
                    console.error('[BasicInfoTab] Failed to fetch companies:', err);
                    setHasFetchedBasicUtils(true);
                } finally {
                    setLoadingBasicUtils(false);
                }
            })();
        }
    }, [isEditingBasic, hasFetchedBasicUtils, loadingBasicUtils]);

    // Fetch filtered locations based on selected company
    useEffect(() => {
        if (!isEditingBasic || !basicForm.employee_company) {
            setLocationsList([]);
            return;
        }
        employeeApi.getUtils({ location: 'true', company_id: basicForm.employee_company })
            .then(res => {
                const list = res?.locations?.results || res?.locations || [];
                setLocationsList(list);
            })
            .catch(err => console.error('[BasicInfoTab] Failed to fetch locations:', err));
    }, [isEditingBasic, basicForm.employee_company]);

    // Fetch filtered designations based on selected company
    useEffect(() => {
        if (!isEditingBasic || !basicForm.employee_company) {
            setDesignationsList([]);
            return;
        }
        employeeApi.getUtils({ designation: 'true', company_id: basicForm.employee_company })
            .then(res => {
                const list = res?.designations?.results || res?.designations || [];
                setDesignationsList(list);
            })
            .catch(err => console.error('[BasicInfoTab] Failed to fetch designations:', err));
    }, [isEditingBasic, basicForm.employee_company]);

    // Fetch filtered departments based on selected company & working location
    useEffect(() => {
        if (!isEditingBasic || !basicForm.employee_company) {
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
    }, [isEditingBasic, basicForm.employee_company, basicForm.employee_working_location]);

    // Track previous company to detect changes and reset dependent fields
    const prevCompanyRef = useRef(null);
    useEffect(() => {
        if (isEditingBasic) {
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
    }, [isEditingBasic, basicForm.employee_company]);

    // Load personal utils (religions, blood groups, genders, marital statuses)
    useEffect(() => {
        if (isEditingPersonal && !personalUtils && !loadingPersonalUtils) {
            (async () => {
                setLoadingPersonalUtils(true);
                try {
                    const data = await employeeDetailAPI.getPersonalDetailsUtils();
                    setPersonalUtils(data || {});
                } catch (err) {
                    console.error('[BasicInfoTab] Failed to fetch personal utils:', err);
                } finally {
                    setLoadingPersonalUtils(false);
                }
            })();
        }
    }, [isEditingPersonal, personalUtils, loadingPersonalUtils]);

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

    // Initialize Basic Form
    const handleStartEditBasic = () => {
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
            employee_retired_date: formatDateForInput(employee.employee_retired_date),
            employee_inactive_date: formatDateForInput(employee.employee_inactive_date)
        });
        setIsEditingBasic(true);
    };

    // Save Basic Info
    const handleSaveBasic = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingBasic(true);

        try {
            if (!basicForm.employee_first_name.trim()) {
                throw new Error('First Name is required.');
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

            if (basicForm.employee_status === 'Inactive') {
                if (!basicForm.employee_inactive_date) {
                    throw new Error('Inactive date is required when status is Inactive.');
                }
                if (joiningDate && new Date(basicForm.employee_inactive_date) < joiningDate) {
                    throw new Error('Inactive date cannot be before joining date.');
                }
            }

            const basicData = {
                employee_first_name: basicForm.employee_first_name.trim(),
                employee_middle_name: basicForm.employee_middle_name ? basicForm.employee_middle_name.trim() : '',
                employee_last_name: basicForm.employee_last_name ? basicForm.employee_last_name.trim() : '',
                employee_company: basicForm.employee_company ? Number(basicForm.employee_company) : null,
                employee_department: basicForm.employee_department ? Number(basicForm.employee_department) : null,
                employee_designation: basicForm.employee_designation ? Number(basicForm.employee_designation) : null,
                employee_appointment_location: basicForm.employee_appointment_location ? Number(basicForm.employee_appointment_location) : null,
                employee_working_location: basicForm.employee_working_location ? Number(basicForm.employee_working_location) : null,
                employee_salary_location: basicForm.employee_salary_location ? Number(basicForm.employee_salary_location) : null,
                employee_status: basicForm.employee_status || 'Active',
                employee_hiring_date: basicForm.employee_hiring_date || null,
                employee_joining_date: basicForm.employee_joining_date || null,
                employee_resigned_date: basicForm.employee_status === 'Resigned' ? (basicForm.employee_resigned_date || null) : null,
                employee_termination_date: basicForm.employee_status === 'Terminated' ? (basicForm.employee_termination_date || null) : null,
                employee_retired_date: basicForm.employee_status === 'Retired' ? (basicForm.employee_retired_date || null) : null,
                employee_inactive_date: basicForm.employee_status === 'Inactive' ? (basicForm.employee_inactive_date || null) : null
            };

            await employeeDetailAPI.updateBasicDetails(employee.employee_id, basicData, null);

            showToast('Employment details updated successfully', 'success');
            setIsEditingBasic(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving basic details:', err);
            showToast(err.message || 'Failed to save employment details.', 'error');
        } finally {
            setSubmittingBasic(false);
        }
    };

    // Initialize Personal Form
    const handleStartEditPersonal = () => {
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
        setIsEditingPersonal(true);
    };

    // Save Personal Info
    const handleSavePersonal = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingPersonal(true);

        try {
            if (!personalForm.employee_gender) {
                throw new Error('Gender is required.');
            }
            if (!personalForm.employee_fathers_name?.trim()) {
                throw new Error("Father's Name is required.");
            }
            if (!personalForm.employee_mothers_name?.trim()) {
                throw new Error("Mother's Name is required.");
            }
            if (!personalForm.employee_marital_status) {
                throw new Error('Marital Status is required.');
            }
            if (personalForm.employee_marital_status === 'Married' && !personalForm.employee_spouse_name?.trim()) {
                throw new Error('Spouse name is required when marital status is Married.');
            }
            if (!personalForm.employee_date_of_birth) {
                throw new Error('Date of Birth is required.');
            }

            const dob = new Date(personalForm.employee_date_of_birth);
            const today = new Date();
            if (isNaN(dob.getTime())) {
                throw new Error('Invalid Date of Birth.');
            }
            if (dob >= today) {
                throw new Error('Date of Birth must be a past date.');
            }
            let age = today.getFullYear() - dob.getFullYear();
            const m = today.getMonth() - dob.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
                age--;
            }
            if (age < 18) {
                throw new Error('Employee must be at least 18 years old.');
            }

            const personalData = {
                employee_gender: personalForm.employee_gender,
                employee_fathers_name: personalForm.employee_fathers_name.trim(),
                employee_mothers_name: personalForm.employee_mothers_name.trim(),
                employee_marital_status: personalForm.employee_marital_status,
                employee_spouse_name: personalForm.employee_marital_status === 'Married' ? personalForm.employee_spouse_name.trim() : '',
                employee_blood_group: personalForm.employee_blood_group || null,
                employee_religion: personalForm.employee_religion || 'Islam',
                employee_date_of_birth: personalForm.employee_date_of_birth
            };

            const hasPersonalInfo = !!employee.personal_information;
            if (hasPersonalInfo) {
                await employeeDetailAPI.updatePersonalDetails(employee.employee_id, personalData);
            } else {
                personalData.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createPersonalDetails(personalData);
            }

            showToast('Personal details updated successfully', 'success');
            setIsEditingPersonal(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving personal details:', err);
            showToast(err.message || 'Failed to save personal details.', 'error');
        } finally {
            setSubmittingPersonal(false);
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

    const getAppointmentLocationName = () => {
        if (employee.employee_appointment_location_name) return employee.employee_appointment_location_name;
        if (!employee.employee_appointment_location) return 'Not Assigned';
        const l = locationsList.find(loc => loc.id?.toString() === employee.employee_appointment_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getWorkingLocationName = () => {
        if (employee.employee_working_location_name) return employee.employee_working_location_name;
        if (!employee.employee_working_location) return 'Not Assigned';
        const l = locationsList.find(loc => loc.id?.toString() === employee.employee_working_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getSalaryLocationName = () => {
        if (employee.employee_salary_location_name) return employee.employee_salary_location_name;
        if (!employee.employee_salary_location) return 'Not Assigned';
        const l = locationsList.find(loc => loc.id?.toString() === employee.employee_salary_location?.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
    };

    const getLocationName = (id, defaultName) => {
        if (defaultName) return defaultName;
        if (!id) return 'Not Assigned';
        const l = locationsList.find(loc => loc.id?.toString() === id.toString());
        return l ? (l.location_type ? `${l.name} - ${l.location_type}` : l.name) : 'Not Assigned';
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

    return (
        <div className="w-100">
            <div className="d-flex flex-column gap-3">

                {/* ══════════════════════════════════════════════════
                    1. EMPLOYMENT DETAILS CARD (Basic Info)
                ══════════════════════════════════════════════════ */}
                <EmployeeSectionCard
                    title="Employment Details"
                    icon="solar:case-bold-duotone"
                    iconGradient="linear-gradient(135deg, #1e3a8a, #3b5bdb)"
                    accentColor="#1e3a8a"
                    isEditing={isEditingBasic}
                    onEdit={handleStartEditBasic}
                    onCancel={() => setIsEditingBasic(false)}
                    onSave={handleSaveBasic}
                    submitting={submittingBasic}
                    canUpdate={basicPermissions.canUpdate}
                    editLabel="Edit Info"
                    extraActions={
                        <>
                            {basicPermissions.canAuditView && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowBasicRecordHistoryModal(true)}
                                    label="Basic Info History"
                                    type="button"
                                />
                            )}
                            {basicPermissions.canAuditViewModel && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowBasicModelHistoryModal(true)}
                                    label="Audit History"
                                    type="button"
                                />
                            )}
                        </>
                    }
                    editContent={
                        <Form onSubmit={handleSaveBasic}>
                            <Row className="gy-3">
                                {/* Row 1: Name Fields */}
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">First Name *</Form.Label>
                                        <Form.Control
                                            type="text"
                                            placeholder="Enter first name"
                                            value={basicForm.employee_first_name}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_first_name: e.target.value }))}
                                            disabled={submittingBasic}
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
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Last Name</Form.Label>
                                        <Form.Control
                                            type="text"
                                            placeholder="Enter last name"
                                            value={basicForm.employee_last_name}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_last_name: e.target.value }))}
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 2: Company, Department, Designation */}
                                <Col md={4}>
                                    <CompanyFilter
                                        options={companiesList.map(c => ({ value: c.id?.toString(), label: c.name }))}
                                        value={basicForm.employee_company}
                                        onChange={(e) => setBasicForm(p => ({ ...p, employee_company: e.target.value }))}
                                        disabled={submittingBasic}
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
                                            disabled={submittingBasic}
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
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 3: Appointment, Working, Salary Locations */}
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Appointment Location</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={locationsList.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                            valueKey="value"
                                            labelKey="label"
                                            value={basicForm.employee_appointment_location}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_appointment_location: e.target.value }))}
                                            placeholder="Select Location"
                                            name="employee_appointment_location"
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Working Location</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={locationsList.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                            valueKey="value"
                                            labelKey="label"
                                            value={basicForm.employee_working_location}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_working_location: e.target.value }))}
                                            placeholder="Select Location"
                                            name="employee_working_location"
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={4}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Salary Location</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={locationsList.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }))}
                                            valueKey="value"
                                            labelKey="label"
                                            value={basicForm.employee_salary_location}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_salary_location: e.target.value }))}
                                            placeholder="Select Location"
                                            name="employee_salary_location"
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 4: Status and Status Dates */}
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
                                            disabled={submittingBasic}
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
                                                disabled={submittingBasic}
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
                                                disabled={submittingBasic}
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
                                                disabled={submittingBasic}
                                            />
                                        </Form.Group>
                                    </Col>
                                )}

                                {basicForm.employee_status === 'Inactive' && (
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-semibold text-dark fs-13 text-danger">Inactive Date *</Form.Label>
                                            <UniversalDatePicker
                                                value={basicForm.employee_inactive_date}
                                                onChange={(e) => setBasicForm(p => ({ ...p, employee_inactive_date: e.target.value }))}
                                                required
                                                disabled={submittingBasic}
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
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Joining Date</Form.Label>
                                        <UniversalDatePicker
                                            value={basicForm.employee_joining_date}
                                            onChange={(e) => setBasicForm(p => ({ ...p, employee_joining_date: e.target.value }))}
                                            disabled={submittingBasic}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    }
                >
                    {!basicPermissions.canView ? (
                        <Alert variant="danger" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            You do not have permission to view employment information.
                        </Alert>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px'
                        }}>
                            {[
                                { label: 'Employee ID', value: employee.employee_id, mono: true },
                                { label: 'Employment Status', custom: <EmployeeStatusBadge status={employee.employee_status} /> },
                                { label: 'Company', value: getCompanyName() },
                                { label: 'Department', value: getDepartmentName() },
                                { label: 'Designation', value: getDesignationName() },
                                { label: 'Appointment Location', value: getAppointmentLocationName() },
                                { label: 'Working Location', value: getWorkingLocationName() },
                                { label: 'Salary Location', value: getSalaryLocationName() },
                                { label: 'Hiring Date', value: formatDate(employee.employee_hiring_date) },
                                { label: 'Joining Date', value: formatDate(employee.employee_joining_date) },
                                ...(employee.employee_status === 'Resigned' ? [{ label: 'Resigned Date', value: formatDate(employee.employee_resigned_date) }] : []),
                                ...(employee.employee_status === 'Terminated' ? [{ label: 'Termination Date', value: formatDate(employee.employee_termination_date) }] : []),
                                ...(employee.employee_status === 'Retired' ? [{ label: 'Retired Date', value: formatDate(employee.employee_retired_date) }] : []),
                                ...(employee.employee_status === 'Inactive' ? [{ label: 'Inactive Date', value: formatDate(employee.employee_inactive_date) }] : []),
                            ].map((f, i) => (
                                <EmployeeDetailField
                                    key={i}
                                    label={f.label}
                                    value={f.value}
                                    custom={f.custom}
                                    mono={f.mono}
                                />
                            ))}
                        </div>
                    )}
                </EmployeeSectionCard>

                {/* ══════════════════════════════════════════════════
                    2. PERSONAL DETAILS CARD
                ══════════════════════════════════════════════════ */}
                <EmployeeSectionCard
                    title="Personal Details"
                    icon="solar:user-id-bold-duotone"
                    iconGradient="linear-gradient(135deg, #0d9488, #06b6d4)"
                    accentColor="#0d9488"
                    isEditing={isEditingPersonal}
                    onEdit={handleStartEditPersonal}
                    onCancel={() => setIsEditingPersonal(false)}
                    onSave={handleSavePersonal}
                    submitting={submittingPersonal}
                    canUpdate={personalPermissions.canUpdate}
                    canCreate={personalPermissions.canUpdate}
                    hasData={!!employee.personal_information}
                    extraActions={
                        <>
                            {personalPermissions.canAuditView && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowPersonalRecordHistoryModal(true)}
                                    label="Personal Info History"
                                    type="button"
                                />
                            )}
                            {personalPermissions.canAuditViewModel && (
                                <HistoryButton
                                    variant="outline-secondary"
                                    size="xs"
                                    onClick={() => setShowPersonalModelHistoryModal(true)}
                                    label="Audit History"
                                    type="button"
                                />
                            )}
                        </>
                    }
                    editContent={
                        <Form onSubmit={handleSavePersonal}>
                            <Row className="g-3">
                                {/* Row 1: Gender & Date of Birth */}
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13 text-danger">Gender *</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={genderOptions.length > 0 ? genderOptions : [
                                                { value: 'male', label: 'Male' },
                                                { value: 'female', label: 'Female' },
                                                { value: 'other', label: 'Other' }
                                            ]}
                                            value={personalForm.employee_gender}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_gender: e.target.value }))}
                                            valueKey="value"
                                            labelKey="label"
                                            placeholder="Select Gender"
                                            isClearable={false}
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13 text-danger">Date of Birth *</Form.Label>
                                        <UniversalDatePicker
                                            value={personalForm.employee_date_of_birth}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_date_of_birth: e.target.value }))}
                                            required
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 2: Father's Name & Mother's Name */}
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13 text-danger">Father's Name *</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={personalForm.employee_fathers_name}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_fathers_name: e.target.value }))}
                                            placeholder="Enter Father's Name"
                                            required
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13 text-danger">Mother's Name *</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={personalForm.employee_mothers_name}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_mothers_name: e.target.value }))}
                                            placeholder="Enter Mother's Name"
                                            required
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 3: Religion & Marital Status */}
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Religion</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={religionOptions.length > 0 ? religionOptions : [
                                                { value: 'Islam', label: 'Islam' },
                                                { value: 'Hinduism', label: 'Hinduism' },
                                                { value: 'Christianity', label: 'Christianity' },
                                                { value: 'Buddhism', label: 'Buddhism' },
                                                { value: 'Other', label: 'Other' }
                                            ]}
                                            value={personalForm.employee_religion}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_religion: e.target.value }))}
                                            valueKey="value"
                                            labelKey="label"
                                            placeholder="Select Religion"
                                            isClearable={false}
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13 text-danger">Marital Status *</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={maritalOptions.length > 0 ? maritalOptions : [
                                                { value: 'Single', label: 'Single' },
                                                { value: 'Married', label: 'Married' },
                                                { value: 'Divorced', label: 'Divorced' },
                                                { value: 'Widowed', label: 'Widowed' }
                                            ]}
                                            value={personalForm.employee_marital_status}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_marital_status: e.target.value }))}
                                            valueKey="value"
                                            labelKey="label"
                                            placeholder="Select Marital Status"
                                            isClearable={false}
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>

                                {/* Row 4: Spouse Name (if Married) & Blood Group */}
                                {personalForm.employee_marital_status === 'Married' && (
                                    <Col md={6}>
                                        <Form.Group>
                                            <Form.Label className="fw-semibold text-dark fs-13 text-danger">Spouse Name *</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={personalForm.employee_spouse_name}
                                                onChange={(e) => setPersonalForm(p => ({ ...p, employee_spouse_name: e.target.value }))}
                                                placeholder="Enter Spouse Name"
                                                required
                                                disabled={submittingPersonal}
                                            />
                                        </Form.Group>
                                    </Col>
                                )}
                                <Col md={personalForm.employee_marital_status === 'Married' ? 6 : 12}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold text-dark fs-13">Blood Group</Form.Label>
                                        <UniversalSearchableDropdown
                                            options={bloodGroupOptions.length > 0 ? bloodGroupOptions : [
                                                { value: 'A+', label: 'A+' },
                                                { value: 'A-', label: 'A-' },
                                                { value: 'B+', label: 'B+' },
                                                { value: 'B-', label: 'B-' },
                                                { value: 'AB+', label: 'AB+' },
                                                { value: 'AB-', label: 'AB-' },
                                                { value: 'O+', label: 'O+' },
                                                { value: 'O-', label: 'O-' }
                                            ]}
                                            value={personalForm.employee_blood_group}
                                            onChange={(e) => setPersonalForm(p => ({ ...p, employee_blood_group: e.target.value }))}
                                            valueKey="value"
                                            labelKey="label"
                                            placeholder="Select Blood Group"
                                            isClearable={true}
                                            disabled={submittingPersonal}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Form>
                    }
                >
                    {!personalPermissions.canView ? (
                        <Alert variant="danger" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            You do not have permission to view personal information.
                        </Alert>
                    ) : (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px'
                        }}>
                            {[
                                { label: 'Gender', value: employee.personal_information?.employee_gender || 'Not Set' },
                                { label: 'Date of Birth', value: formatDate(employee.personal_information?.employee_date_of_birth) },
                                { label: "Father's Name", value: employee.personal_information?.employee_fathers_name || 'Not Set' },
                                { label: "Mother's Name", value: employee.personal_information?.employee_mothers_name || 'Not Set' },
                                { label: 'Religion', value: employee.personal_information?.employee_religion || 'Not Set' },
                                { label: 'Marital Status', value: employee.personal_information?.employee_marital_status || 'Not Set' },
                                ...(employee.personal_information?.employee_marital_status === 'Married'
                                    ? [{ label: 'Spouse Name', value: employee.personal_information?.employee_spouse_name || 'Not Set' }]
                                    : []),
                                { label: 'Blood Group', value: employee.personal_information?.employee_blood_group || 'Not Set' }
                            ].map((f, i) => (
                                <EmployeeDetailField
                                    key={i}
                                    label={f.label}
                                    value={f.value}
                                />
                            ))}
                        </div>
                    )}
                </EmployeeSectionCard>

            </div>

            {/* ══════════════════════════════════════════════════
                3. HISTORY MODALS
            ══════════════════════════════════════════════════ */}

            {/* Basic Information Record History Modal */}
            {showBasicRecordHistoryModal && (
                <RecordHistoryModal
                    show={showBasicRecordHistoryModal}
                    onHide={() => setShowBasicRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getBasicDetailsHistory(employee.employee_id)}
                    modelName="Basic Information"
                />
            )}

            {/* Basic Information Model History Modal */}
            {showBasicModelHistoryModal && (
                <HistoryViewModal
                    show={showBasicModelHistoryModal}
                    onHide={() => setShowBasicModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getBasicDetailsModelHistory()}
                    modelName="Basic Information"
                />
            )}

            {/* Personal Information Record History Modal */}
            {showPersonalRecordHistoryModal && (
                <RecordHistoryModal
                    show={showPersonalRecordHistoryModal}
                    onHide={() => setShowPersonalRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getPersonalDetailsHistory(employee.employee_id)}
                    modelName="Personal Information"
                />
            )}

            {/* Personal Information Model History Modal */}
            {showPersonalModelHistoryModal && (
                <HistoryViewModal
                    show={showPersonalModelHistoryModal}
                    onHide={() => setShowPersonalModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getPersonalDetailsModelHistory()}
                    modelName="Personal Information"
                />
            )}
        </div>
    );
};

export default BasicInfoTab;
