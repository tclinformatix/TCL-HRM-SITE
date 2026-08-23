'use client';

import React, { useState, useRef } from 'react';
import { Card, CardBody, Col, Row, Modal, Form, Alert, Spinner } from 'react-bootstrap';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { showToast } from '@/utils/toast';
import { updateEmployee } from '@/helpers/employeeData';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import { useEffect } from 'react';
import { useBulkPagePermissions } from '@/hooks/usePermissions';

const EmployeeProfileCard = ({
    employee,
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, canExport: false, isReadOnly: true },
    onRefresh
}) => {
    const params = useParams();
    const employeeId = params.employeeId;

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-personal-information': ['update']
    });
    const canUpdate = subPermissionsLoading ? false : hasSubPermission('employee-personal-information', 'update');

    const fileInputRef = useRef(null);
    const [isHovered, setIsHovered] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

    // Edit Modal States
    const [showEditModal, setShowEditModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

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
        employee_retired_date: ''
    });

    const [companiesList, setCompaniesList] = useState([]);
    const [departmentsList, setDepartmentsList] = useState([]);
    const [designationsList, setDesignationsList] = useState([]);
    const [locationsList, setLocationsList] = useState([]);
    const [loadingUtils, setLoadingUtils] = useState(false);
    const [hasFetchedUtils, setHasFetchedUtils] = useState(false);

    // Reset hasFetchedUtils when edit modal is closed
    useEffect(() => {
        if (!showEditModal) {
            setHasFetchedUtils(false);
        }
    }, [showEditModal]);

    // Fetch companies list (static) once when edit modal is shown
    useEffect(() => {
        if (showEditModal && !hasFetchedUtils && !loadingUtils) {
            (async () => {
                setLoadingUtils(true);
                try {
                    const utils = await employeeApi.getUtils({ static: 'true' });
                    setCompaniesList(utils.companies || []);
                    setHasFetchedUtils(true);
                } catch (err) {
                    console.error('[EmployeeProfileCard] Failed to fetch companies:', err);
                    setHasFetchedUtils(true);
                } finally {
                    setLoadingUtils(false);
                }
            })();
        }
    }, [showEditModal, hasFetchedUtils, loadingUtils]);

    // Fetch filtered locations based on selected company
    useEffect(() => {
        if (!showEditModal || !form.employee_company) {
            setLocationsList([]);
            return;
        }
        employeeApi.getUtils({ location: 'true', company_id: form.employee_company })
            .then(res => {
                const list = res?.locations?.results || res?.locations || [];
                setLocationsList(list);
            })
            .catch(err => console.error('[EmployeeProfileCard] Failed to fetch locations:', err));
    }, [showEditModal, form.employee_company]);

    // Fetch filtered designations based on selected company
    useEffect(() => {
        if (!showEditModal || !form.employee_company) {
            setDesignationsList([]);
            return;
        }
        employeeApi.getUtils({ designation: 'true', company_id: form.employee_company })
            .then(res => {
                const list = res?.designations?.results || res?.designations || [];
                setDesignationsList(list);
            })
            .catch(err => console.error('[EmployeeProfileCard] Failed to fetch designations:', err));
    }, [showEditModal, form.employee_company]);

    // Fetch filtered departments based on selected company & working location
    useEffect(() => {
        if (!showEditModal || !form.employee_company) {
            setDepartmentsList([]);
            return;
        }
        const params = { department: 'true', company_id: form.employee_company };
        if (form.employee_working_location) {
            params.location_id = form.employee_working_location;
        }
        employeeApi.getUtils(params)
            .then(res => {
                const list = res?.departments?.results || res?.departments || [];
                setDepartmentsList(list);
            })
            .catch(err => console.error('[EmployeeProfileCard] Failed to fetch departments:', err));
    }, [showEditModal, form.employee_company, form.employee_working_location]);

    // Track previous company to detect changes and reset dependent fields
    const prevCompanyRef = useRef(null);
    useEffect(() => {
        if (showEditModal) {
            if (prevCompanyRef.current !== null && prevCompanyRef.current !== form.employee_company) {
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
            prevCompanyRef.current = null;
        }
    }, [showEditModal, form.employee_company]);

    if (!employee) return null;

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
                return 'bg-dark bg-opacity-10 text-dark border border-dark border-opacity-25';
            default:
                return 'bg-light text-dark border';
        }
    };

    const getStatusBorderColor = (status) => {
        switch (status) {
            case 'Active':
                return '#28a745';
            case 'Inactive':
                return '#6c757d';
            case 'On Leave':
                return '#ffc107';
            case 'Resigned':
                return '#17a2b8';
            case 'Terminated':
                return '#dc3545';
            case 'Retired':
                return '#343a40';
            default:
                return '#dee2e6';
        }
    };

    const getStatusGlowColor = (status) => {
        switch (status) {
            case 'Active':
                return '0 0 15px rgba(40, 167, 69, 0.45)';
            case 'Inactive':
                return '0 0 15px rgba(108, 117, 125, 0.3)';
            case 'On Leave':
                return '0 0 15px rgba(255, 193, 7, 0.45)';
            case 'Resigned':
                return '0 0 15px rgba(23, 162, 184, 0.4)';
            case 'Terminated':
                return '0 0 15px rgba(220, 53, 69, 0.45)';
            case 'Retired':
                return '0 0 15px rgba(52, 58, 64, 0.4)';
            default:
                return '0 0 10px rgba(0, 0, 0, 0.1)';
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'Not Set';
        return new Date(dateString).toLocaleDateString('en-US', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        return dateString.substring(0, 10);
    };

    const getEmployeeName = () => {
        if (employee.contact_information?.employee_id_details?.employee_full_name) {
            return employee.contact_information.employee_id_details.employee_full_name;
        }
        const nameParts = [
            employee.employee_first_name,
            employee.employee_middle_name,
            employee.employee_last_name
        ].filter(Boolean);
        return nameParts.length > 0 ? nameParts.join(' ') : 'N/A';
    };

    const getCompanyName = () => {
        if (employee.employee_company_name) return employee.employee_company_name;
        if (employee.employee_company && Array.isArray(companiesList)) {
            const company = companiesList.find(c => c.id && c.id.toString() === employee.employee_company.toString());
            return company?.name || 'Company Not Found';
        }
        return 'Not Assigned';
    };

    const getDepartmentName = () => {
        if (employee.employee_department_name) return employee.employee_department_name;
        if (employee.employee_department && Array.isArray(departmentsList)) {
            const department = departmentsList.find(d => d.id && d.id.toString() === employee.employee_department.toString());
            return department?.name || 'Department Not Found';
        }
        return 'Not Assigned';
    };

    const getDesignationName = () => {
        if (employee.employee_designation_name) return employee.employee_designation_name;
        if (employee.employee_designation && Array.isArray(designationsList)) {
            const designation = designationsList.find(d => d.id && d.id.toString() === employee.employee_designation.toString());
            return designation?.title || 'Designation Not Found';
        }
        return 'Not Assigned';
    };

    const getWorkingLocation = () => {
        if (employee.employee_working_location_name) return employee.employee_working_location_name;
        if (employee.employee_working_location && Array.isArray(locationsList)) {
            const location = locationsList.find(l => l.id && l.id.toString() === employee.employee_working_location.toString());
            return location ? `${location.name} - ${location.location_type}` : 'Location Not Found';
        }
        return 'Not Set';
    };

    const getSalaryLocation = () => {
        if (employee.employee_salary_location_name) return employee.employee_salary_location_name;
        if (employee.employee_salary_location && Array.isArray(locationsList)) {
            const location = locationsList.find(l => l.id && l.id.toString() === employee.employee_salary_location.toString());
            return location ? `${location.name} - ${location.location_type}` : 'Location Not Found';
        }
        return 'Not Set';
    };

    const getAppointmentLocation = () => {
        if (employee.employee_appointment_location_name) return employee.employee_appointment_location_name;
        if (employee.employee_appointment_location && Array.isArray(locationsList)) {
            const location = locationsList.find(l => l.id && l.id.toString() === employee.employee_appointment_location.toString());
            return location ? `${location.name} - ${location.location_type}` : 'Location Not Found';
        }
        return 'Not Set';
    };

    // Construct Basic Data helper for API updates
    const getBasicDataForAPI = (formValues) => {
        return {
            employee_id: employee.employee_id,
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
            employee_retired_date: formValues.employee_status === 'Retired' ? formValues.employee_retired_date || null : null
        };
    };

    // Direct Profile Picture Update
    const handleAvatarClick = () => {
        if (!uiPermissions.canUpdate) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Simple size limit check (e.g. 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showToast('Photo must be smaller than 5MB.', 'danger');
            return;
        }

        try {
            setIsUploadingPhoto(true);

            // Construct payload with existing values + new photo file
            const basicData = getBasicDataForAPI({
                employee_first_name: employee.employee_first_name,
                employee_middle_name: employee.employee_middle_name,
                employee_last_name: employee.employee_last_name,
                employee_company: employee.employee_company,
                employee_department: employee.employee_department,
                employee_designation: employee.employee_designation,
                employee_appointment_location: employee.employee_appointment_location,
                employee_working_location: employee.employee_working_location,
                employee_salary_location: employee.employee_salary_location,
                employee_status: employee.employee_status,
                employee_hiring_date: formatDateForInput(employee.employee_hiring_date),
                employee_joining_date: formatDateForInput(employee.employee_joining_date),
                employee_resigned_date: formatDateForInput(employee.employee_resigned_date),
                employee_termination_date: formatDateForInput(employee.employee_termination_date),
                employee_retired_date: formatDateForInput(employee.employee_retired_date)
            });

            await updateEmployee(employeeId, basicData, file);
            showToast('Profile picture updated successfully', 'success');
            
            if (onRefresh) {
                await onRefresh();
            } else {
                window.location.reload();
            }
        } catch (error) {
            console.error('Failed to upload photo:', error);
            showToast(error.message || 'Failed to update profile picture', 'danger');
        } finally {
            setIsUploadingPhoto(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Details Modal Logic
    const handleOpenEditModal = () => {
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
            employee_retired_date: formatDateForInput(employee.employee_retired_date)
        });
        setErrorMsg('');
        setShowEditModal(true);
    };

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

        try {
            setIsSubmitting(true);
            const basicData = getBasicDataForAPI(form);

            await updateEmployee(employeeId, basicData, null);
            showToast('Employee profile updated successfully', 'success');
            setShowEditModal(false);
            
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

    const getCompanyOptions = () => companiesList.map(c => ({ value: c.id?.toString(), label: c.name }));
    const getDepartmentOptions = () => departmentsList.map(d => ({ value: d.id?.toString(), label: d.name }));
    const getDesignationOptions = () => designationsList.map(d => ({ value: d.id?.toString(), label: d.title }));
    const getLocationOptions = () => locationsList.map(l => ({ value: l.id?.toString(), label: `${l.name} - ${l.location_type || ''}` }));

    const fields = [
        { label: 'Company', value: getCompanyName(), icon: 'solar:square-academic-cap-broken' },
        { label: 'Department', value: getDepartmentName(), icon: 'solar:structure-broken' },
        { label: 'Designation', value: getDesignationName(), icon: 'solar:user-speak-broken' },
        { label: 'Hiring Date', value: formatDate(employee.employee_hiring_date), icon: 'solar:calendar-date-broken' },
        { label: 'Joining Date', value: formatDate(employee.employee_joining_date), icon: 'solar:calendar-add-broken' },
        { label: 'Working Location', value: getWorkingLocation(), icon: 'solar:map-point-broken' },
        { label: 'Appointment Location', value: getAppointmentLocation(), icon: 'solar:routing-broken' },
        { label: 'Salary Location', value: getSalaryLocation(), icon: 'solar:wallet-money-broken' }
    ];

    return (
        <>
            <Card 
                className="mb-4 shadow-sm rounded-3 overflow-hidden"
                style={{
                    background: 'rgba(255, 255, 255, 0.75)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderColor: 'rgba(226, 232, 240, 0.8)',
                    borderWidth: '1px',
                    borderStyle: 'solid'
                }}
            >
                {/* Decorative Mesh Gradient Cover Banner */}
                <div 
                    className="w-100" 
                    style={{ 
                        height: '85px', 
                        background: 'linear-gradient(135deg, #3e60d5 0%, #6889ff 100%)' 
                    }}
                />

                <CardBody className="p-4 pt-0">
                    {/* Profile Header Banner (Vertical for Sidebar) */}
                    <div className="d-flex flex-column align-items-center text-center pb-3.5 mb-2 border-bottom border-light-subtle">
                        
                        {/* Profile Picture Container (Overlapping the Banner) */}
                        <div 
                            className="position-relative cursor-pointer mb-2.5 shadow-sm rounded-circle"
                            style={{ 
                                width: 100, 
                                height: 100,
                                marginTop: '-50px',
                                zIndex: 4
                            }}
                            onClick={handleAvatarClick}
                            onMouseEnter={() => setIsHovered(true)}
                            onMouseLeave={() => setIsHovered(false)}
                        >
                            {employee.employee_photo ? (
                                <Image
                                    src={employee.employee_photo}
                                    alt="employee"
                                    className="rounded-circle border border-4 border-white shadow"
                                    width={100}
                                    height={100}
                                    style={{ 
                                        objectFit: 'cover',
                                        boxShadow: getStatusGlowColor(employee.employee_status)
                                    }}
                                />
                            ) : (
                                <div 
                                    className="rounded-circle bg-primary bg-opacity-10 d-flex align-items-center justify-content-center shadow border border-4 border-white" 
                                    style={{ 
                                        width: 100, 
                                        height: 100,
                                        boxShadow: getStatusGlowColor(employee.employee_status)
                                    }}
                                >
                                    <IconifyIcon icon="solar:user-broken" className="text-primary" style={{ fontSize: '2.8rem' }} />
                                </div>
                            )}

                             {/* Camera overlay on Hover */}
                            {canUpdate && (
                                <div 
                                    className="position-absolute d-flex flex-column align-items-center justify-content-center rounded-circle"
                                    style={{
                                        top: 0,
                                        left: 0,
                                        width: '100%',
                                        height: '100%',
                                        backgroundColor: 'rgba(0, 0, 0, 0.45)',
                                        opacity: isHovered ? 1 : 0,
                                        transition: 'all 0.2s ease-in-out',
                                        zIndex: 5
                                    }}
                                >
                                    <IconifyIcon icon="solar:camera-add-broken" className="text-white mb-1" style={{ fontSize: '1.2rem' }} />
                                    <span className="text-white fs-10 fw-bold">Update Photo</span>
                                </div>
                            )}

                            {/* Floating white minimalist camera badge */}
                            {canUpdate && (
                                <div 
                                    className="position-absolute bg-white text-dark rounded-circle d-flex align-items-center justify-content-center shadow-sm border"
                                    style={{ 
                                        bottom: 2, 
                                        right: 2, 
                                        width: 28, 
                                        height: 28, 
                                        zIndex: 6
                                    }}
                                >
                                    {isUploadingPhoto ? (
                                        <Spinner animation="border" variant="secondary" style={{ width: 10, height: 10 }} />
                                    ) : (
                                        <IconifyIcon icon="solar:camera-bold" style={{ fontSize: '0.95rem', color: '#555' }} />
                                    )}
                                </div>
                            )}

                            {/* Hidden file input */}
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                onChange={handleFileChange} 
                                accept="image/*" 
                                style={{ display: 'none' }} 
                            />
                        </div>

                        {/* Employee Name Details */}
                        <div className="d-flex flex-column align-items-center w-100">
                            <h3 className="fw-bold mb-1 text-dark fs-16">{getEmployeeName()}</h3>
                            <div className="d-flex align-items-center justify-content-center gap-1.5 mb-2.5">
                                <span className={`badge rounded-pill ${getStatusBadgeClass(employee.employee_status)} fs-9 px-2.5 py-0.5 select-none`}>
                                    {employee.employee_status}
                                </span>
                                <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-10 fs-9 px-2.5 py-0.5 select-none font-mono">
                                    ID: {employee.employee_id}
                                </span>
                            </div>
                            <span className="text-primary fw-bold mb-0.5 fs-12">
                                {getDesignationName()}
                            </span>
                            <span className="text-muted fs-11">
                                {getDepartmentName()}
                            </span>
                        </div>

                        {/* Edit Button (Premium Soft to Solid Hover style) */}
                        {canUpdate && (
                            <div className="mt-3.5 w-100">
                                <button 
                                    type="button"
                                    className="d-flex align-items-center justify-content-center gap-1.5 w-100 py-2 fs-12 fw-bold"
                                    style={{
                                        borderRadius: '8px',
                                        backgroundColor: 'rgba(62, 96, 213, 0.07)',
                                        color: '#3e60d5',
                                        border: '1px solid rgba(62, 96, 213, 0.15)',
                                        boxShadow: '0 1px 2px rgba(62, 96, 213, 0.05)',
                                        transition: 'all 0.15s ease-in-out',
                                        cursor: 'pointer'
                                    }}
                                    onClick={handleOpenEditModal}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#3e60d5';
                                        e.currentTarget.style.color = '#ffffff';
                                        e.currentTarget.style.borderColor = '#3e60d5';
                                        e.currentTarget.style.boxShadow = '0 4px 6px rgba(62, 96, 213, 0.15)';
                                        e.currentTarget.querySelector('svg').style.color = '#ffffff';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = 'rgba(62, 96, 213, 0.07)';
                                        e.currentTarget.style.color = '#3e60d5';
                                        e.currentTarget.style.borderColor = 'rgba(62, 96, 213, 0.15)';
                                        e.currentTarget.style.boxShadow = '0 1px 2px rgba(62, 96, 213, 0.05)';
                                        e.currentTarget.querySelector('svg').style.color = '#3e60d5';
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-2-broken" width={14} height={14} style={{ color: '#3e60d5', transition: 'color 0.15s ease-in-out' }} />
                                    Edit Profile
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Key Work Info (Premium Glass-on-Glass Interactive Cards Grid) */}
                    <Row className="g-3 mt-4">
                        {fields.map((field, index) => (
                            <Col key={index} xs={6}>
                                <div 
                                    className="rounded-3 d-flex flex-column h-100 text-start shadow-sm"
                                    style={{
                                        padding: '14px 16px',
                                        backgroundColor: 'rgba(255, 255, 255, 0.6)',
                                        backdropFilter: 'blur(8px)',
                                        WebkitBackdropFilter: 'blur(8px)',
                                        border: '1px solid rgba(226, 232, 240, 0.65)',
                                        transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                                        cursor: 'default'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
                                        e.currentTarget.style.borderColor = '#3e60d5';
                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                        e.currentTarget.style.boxShadow = '0 8px 24px rgba(62, 96, 213, 0.08)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.6)';
                                        e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.65)';
                                        e.currentTarget.style.transform = 'none';
                                        e.currentTarget.style.boxShadow = ''; // restore shadow-sm
                                    }}
                                >
                                    <span className="fs-9 fw-bold text-uppercase tracking-wider" style={{ color: '#64748b', letterSpacing: '0.6px' }}>{field.label}</span>
                                    <span 
                                        className="mb-0 fw-bold fs-12 mt-1 text-truncate text-dark"
                                        style={{ color: '#0f172a' }}
                                        title={field.value}
                                    >
                                        {field.value || '—'}
                                    </span>
                                </div>
                            </Col>
                        ))}
                    </Row>
                </CardBody>
            </Card>

            {/* Edit Profile Modal */}
            <Modal show={showEditModal} onHide={() => !isSubmitting && setShowEditModal(false)} size="lg" centered>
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
                                        options={getCompanyOptions()}
                                        valueKey="value"
                                        labelKey="label"
                                        value={form.employee_company}
                                        onChange={(e) => setForm(p => ({ ...p, employee_company: e.target.value }))}
                                        placeholder="Select Company"
                                        name="employee_company"
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13">Department</Form.Label>
                                    <UniversalSearchableDropdown
                                        options={getDepartmentOptions()}
                                        valueKey="value"
                                        labelKey="label"
                                        value={form.employee_department}
                                        onChange={(e) => setForm(p => ({ ...p, employee_department: e.target.value }))}
                                        placeholder="Select Department"
                                        name="employee_department"
                                        disabled={isSubmitting}
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13">Designation</Form.Label>
                                    <UniversalSearchableDropdown
                                        options={getDesignationOptions()}
                                        valueKey="value"
                                        labelKey="label"
                                        value={form.employee_designation}
                                        onChange={(e) => setForm(p => ({ ...p, employee_designation: e.target.value }))}
                                        placeholder="Select Designation"
                                        name="employee_designation"
                                        disabled={isSubmitting}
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
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Modal.Body>
                    <Modal.Footer>
                        <AppButton
                            variant="light"
                            onClick={() => setShowEditModal(false)}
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
        </>
    );
};

export default EmployeeProfileCard;