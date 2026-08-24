'use client';

import React, { useState, useRef } from 'react';
import { Modal, Form, Alert, Spinner, Row, Col } from 'react-bootstrap';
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
import { useLayoutContext } from '@/context/useLayoutContext';

const EmployeeProfileCard = ({
    employee,
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, canExport: false, isReadOnly: true },
    onRefresh
}) => {
    const params = useParams();
    const employeeId = params.employeeId;

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee': ['update'],
        'employees': ['update'],
        'employee-personal-information': ['update']
    });
    const canUpdate = subPermissionsLoading ? false : (hasSubPermission('employee', 'update') || hasSubPermission('employees', 'update') || hasSubPermission('employee-personal-information', 'update'));

    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const fileInputRef = useRef(null);
    const [isHovered, setIsHovered] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [photoError, setPhotoError] = useState(false);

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
        employee_retired_date: '',
        employee_inactive_date: ''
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
            employee_retired_date: formValues.employee_status === 'Retired' ? formValues.employee_retired_date || null : null,
            employee_inactive_date: formValues.employee_status === 'Inactive' ? formValues.employee_inactive_date || null : null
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
                employee_retired_date: formatDateForInput(employee.employee_retired_date),
                employee_inactive_date: formatDateForInput(employee.employee_inactive_date)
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
            showToast(error.message || 'Failed to update profile photo', 'danger');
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
            employee_retired_date: formatDateForInput(employee.employee_retired_date),
            employee_inactive_date: formatDateForInput(employee.employee_inactive_date)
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

    return (
        <>
            <div
                className="mb-4 overflow-hidden"
                style={{
                    borderRadius: '18px',
                    boxShadow: isDark
                        ? '0 8px 32px rgba(15, 23, 42, 0.25)'
                        : '0 8px 24px rgba(30, 58, 138, 0.15)',
                    border: isDark ? '1px solid #1e293b' : '1px solid #93c5fd',
                    background: isDark ? '#0f172a' : '#1e3a8a'
                }}
            >
                {/* ── HEADER ── */}
                <div
                    className="position-relative"
                    style={{
                        padding: '32px 20px 52px',
                        background: isDark
                            ? 'linear-gradient(160deg, #0b1120 0%, #111827 55%, #0f172a 100%)'
                            : 'linear-gradient(160deg, #1a2f56 0%, #1e3a8a 50%, #2d5299 100%)',
                        overflow: 'hidden'
                    }}
                >
                    {/* Grid texture */}
                    <div style={{
                        position: 'absolute', inset: 0,
                        opacity: isDark ? 0.035 : 0.06,
                        backgroundImage: 'repeating-linear-gradient(0deg, #fff 0px, #fff 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, #fff 0px, #fff 1px, transparent 1px, transparent 28px)'
                    }} />
                    {/* Glow orbs */}
                    <div style={{
                        position: 'absolute', top: -60, right: -60, width: 200, height: 200,
                        borderRadius: '50%',
                        background: isDark
                            ? 'radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 65%)'
                            : 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 65%)'
                    }} />
                    <div style={{
                        position: 'absolute', bottom: -40, left: -40, width: 160, height: 160,
                        borderRadius: '50%',
                        background: isDark
                            ? 'radial-gradient(circle, rgba(59,130,246,0.14) 0%, transparent 70%)'
                            : 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 70%)'
                    }} />

                    {/* Edit icon-button top-right */}
                    {canUpdate && (
                        <button
                            type="button"
                            onClick={handleOpenEditModal}
                            title="Edit Profile"
                            style={{
                                position: 'absolute', top: 12, right: 12, zIndex: 10,
                                width: 30, height: 30, borderRadius: '8px',
                                background: 'rgba(255,255,255,0.07)',
                                border: '1px solid rgba(255,255,255,0.11)',
                                color: 'rgba(255,255,255,0.6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                cursor: 'pointer', transition: 'all 0.18s ease'
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.background = 'rgba(99,102,241,0.45)';
                                e.currentTarget.style.borderColor = 'rgba(129,140,248,0.5)';
                                e.currentTarget.style.color = '#fff';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.11)';
                                e.currentTarget.style.color = 'rgba(255,255,255,0.6)';
                            }}
                        >
                            <IconifyIcon icon="solar:pen-2-bold" style={{ fontSize: '0.8rem' }} />
                        </button>
                    )}

                    {/* Centered Avatar */}
                    <div className="d-flex flex-column align-items-center position-relative" style={{ zIndex: 2 }}>
                        {/* Avatar ring wrapper */}
                        <div
                            className="position-relative cursor-pointer"
                            style={{ marginBottom: 16 }}
                            onClick={handleAvatarClick}
                            onMouseEnter={() => setIsHovered(true)}
                            onMouseLeave={() => setIsHovered(false)}
                        >
                            <div style={{
                                width: 96, height: 96, borderRadius: '50%',
                                padding: 3,
                                background: `conic-gradient(${getStatusBorderColor(employee.employee_status)} 0%, ${getStatusBorderColor(employee.employee_status)} 75%, rgba(255,255,255,0.12) 100%)`,
                                boxShadow: getStatusGlowColor(employee.employee_status)
                            }}>
                                <div style={{ width: '100%', height: '100%', borderRadius: '50%', padding: 3, background: isDark ? '#0f172a' : '#1e3a8a' }}>
                                    {employee.employee_photo && !photoError ? (
                                        <Image
                                            src={employee.employee_photo} alt=""
                                            width={84} height={84}
                                            style={{ objectFit: 'cover', borderRadius: '50%', width: '100%', height: '100%', display: 'block' }}
                                            onError={() => setPhotoError(true)}
                                            unoptimized
                                        />
                                    ) : (
                                        <div className="d-flex align-items-center justify-content-center"
                                            style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'linear-gradient(135deg, #1e3a8a, #4f46e5)' }}>
                                            <IconifyIcon icon="solar:user-bold-duotone" style={{ fontSize: '2.2rem', color: 'rgba(255,255,255,0.88)' }} />
                                        </div>
                                    )}
                                </div>
                            </div>
                            {/* Camera overlay */}
                            {canUpdate && (
                                <div style={{
                                    position: 'absolute', top: 3, left: 3,
                                    width: 'calc(100% - 6px)', height: 'calc(100% - 6px)',
                                    borderRadius: '50%', background: 'rgba(0,0,0,0.52)',
                                    opacity: isHovered ? 1 : 0, transition: 'opacity 0.2s ease',
                                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 5
                                }}>
                                    <IconifyIcon icon="solar:camera-add-bold" style={{ fontSize: '1rem', color: '#fff' }} />
                                    <span style={{ fontSize: '0.55rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>CHANGE</span>
                                </div>
                            )}
                            {/* Camera badge */}
                            {canUpdate && (
                                <div style={{
                                    position: 'absolute', bottom: 4, right: 4, width: 22, height: 22,
                                    borderRadius: '50%', background: '#fff',
                                    border: isDark ? '2px solid #0f172a' : '2px solid #1e3a8a',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    zIndex: 6, boxShadow: '0 2px 6px rgba(0,0,0,0.35)'
                                }}>
                                    {isUploadingPhoto
                                        ? <Spinner animation="border" style={{ width: 9, height: 9, borderWidth: '2px' }} />
                                        : <IconifyIcon icon="solar:camera-bold" style={{ fontSize: '0.65rem', color: '#334155' }} />
                                    }
                                </div>
                            )}
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />
                        </div>

                        {/* Name */}
                        <h4 style={{ color: '#ffffff', fontWeight: 700, fontSize: '1.1rem', marginBottom: 4, textAlign: 'center', letterSpacing: '-0.3px', lineHeight: 1.3 }}>
                            {getEmployeeName()}
                        </h4>

                        {/* Role · Department */}
                        <p style={{ color: '#b8cfe8', fontSize: '0.75rem', fontWeight: 500, marginBottom: 12, textAlign: 'center' }}>
                            {getDesignationName()}
                            {getDepartmentName() !== 'Not Assigned' && (
                                <span style={{ color: '#7aa0c4' }}> &middot; {getDepartmentName()}</span>
                            )}
                        </p>

                        {/* Status + ID pills */}
                        <div className="d-flex align-items-center gap-2">
                            <span
                                className="d-inline-flex align-items-center gap-1"
                                style={{
                                    fontSize: '0.66rem', fontWeight: 700, letterSpacing: '0.35px',
                                    padding: '3px 10px', borderRadius: '20px',
                                    ...(() => {
                                        const s = employee.employee_status;
                                        if (s === 'Active') return { background: 'rgba(34,197,94,0.14)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.28)' };
                                        if (s === 'Inactive') return { background: 'rgba(148,163,184,0.1)', color: '#94a3b8', border: '1px solid rgba(148,163,184,0.18)' };
                                        if (s === 'On Leave') return { background: 'rgba(251,191,36,0.14)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.28)' };
                                        if (s === 'Resigned') return { background: 'rgba(56,189,248,0.12)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.22)' };
                                        if (s === 'Terminated') return { background: 'rgba(248,113,113,0.14)', color: '#f87171', border: '1px solid rgba(248,113,113,0.28)' };
                                        if (s === 'Retired') return { background: 'rgba(100,116,139,0.1)', color: '#64748b', border: '1px solid rgba(100,116,139,0.18)' };
                                        return {};
                                    })()
                                }}
                            >
                                <span style={{
                                    width: 5, height: 5, borderRadius: '50%', display: 'inline-block', flexShrink: 0,
                                    background: (() => {
                                        const s = employee.employee_status;
                                        if (s === 'Active') return '#4ade80';
                                        if (s === 'On Leave') return '#fbbf24';
                                        if (s === 'Resigned') return '#38bdf8';
                                        if (s === 'Terminated') return '#f87171';
                                        return '#94a3b8';
                                    })(),
                                    boxShadow: employee.employee_status === 'Active' ? '0 0 5px #4ade80' : 'none'
                                }} />
                                {employee.employee_status}
                            </span>
                            <span style={{
                                fontSize: '0.66rem', fontWeight: 600, padding: '3px 10px',
                                borderRadius: '20px', fontFamily: 'monospace',
                                background: 'rgba(255,255,255,0.08)',
                                color: '#94b8d4', border: '1px solid rgba(255,255,255,0.14)'
                            }}>
                                #{employee.employee_id}
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── INFO BODY ── */}
                <div style={{ background: isDark ? '#1a2236' : '#ffffff', borderTop: isDark ? '1px solid #2a3550' : 'none' }}>

                    {/* Company banner row */}
                    <div style={{
                        padding: '12px 18px',
                        background: isDark
                            ? 'linear-gradient(90deg, rgba(30,58,138,0.2) 0%, rgba(15,23,42,0.6) 100%)'
                            : 'linear-gradient(90deg, #f0f4ff 0%, #f8fafc 100%)',
                        borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                        display: 'flex', alignItems: 'center', gap: 10
                    }}>
                        <div style={{
                            width: 32, height: 32, borderRadius: '8px', flexShrink: 0,
                            background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 2px 6px rgba(30,58,138,0.25)'
                        }}>
                            <IconifyIcon icon="solar:buildings-3-bold-duotone" style={{ fontSize: '1rem', color: '#fff' }} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '0.62rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Company</div>
                            <div className="text-truncate" style={{ fontSize: '0.84rem', fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }} title={getCompanyName()}>
                                {getCompanyName()}
                            </div>
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div style={{ padding: '14px 16px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        {[
                            { label: 'Department', value: getDepartmentName(), icon: 'solar:structure-bold-duotone', span: 2 },
                            { label: 'Designation', value: getDesignationName(), icon: 'solar:user-speak-bold-duotone', span: 2 },
                            { label: 'Hiring Date', value: formatDate(employee.employee_hiring_date), icon: 'solar:calendar-date-bold-duotone', span: 1 },
                            { label: 'Joining Date', value: formatDate(employee.employee_joining_date), icon: 'solar:calendar-add-bold-duotone', span: 1 },
                            { label: 'Work Location', value: getWorkingLocation(), icon: 'solar:map-point-bold-duotone', span: 2 },
                            { label: 'Appt. Location', value: getAppointmentLocation(), icon: 'solar:routing-bold-duotone', span: 2 },
                            { label: 'Salary Location', value: getSalaryLocation(), icon: 'solar:wallet-money-bold-duotone', span: 2 }
                        ].map((field, i) => (
                            <div
                                key={i}
                                style={{
                                    borderRadius: '10px',
                                    border: isDark ? '1px solid #26354f' : '1px solid #e2e8f0',
                                    background: isDark ? '#141d2e' : '#f8fafc',
                                    padding: '10px 12px',
                                    gridColumn: field.span === 2 ? 'span 2' : 'span 1',
                                    transition: 'all 0.15s ease'
                                }}
                            >
                                <div className="d-flex align-items-center gap-1.5 mb-1">
                                    <IconifyIcon icon={field.icon} style={{ fontSize: '0.85rem', color: isDark ? '#60a5fa' : '#2563eb', flexShrink: 0 }} />
                                    <span style={{
                                        fontSize: '0.64rem', fontWeight: 700,
                                        color: isDark ? '#94a3b8' : '#64748b',
                                        textTransform: 'uppercase', letterSpacing: '0.4px'
                                    }}>
                                        {field.label}
                                    </span>
                                </div>
                                <div
                                    className="text-truncate"
                                    style={{
                                        fontSize: '0.83rem',
                                        fontWeight: 700,
                                        color: isDark ? '#f1f5f9' : '#0f172a',
                                        lineHeight: 1.35
                                    }}
                                    title={field.value}
                                >
                                    {field.value || '—'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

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