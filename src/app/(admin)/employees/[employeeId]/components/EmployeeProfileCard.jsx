'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Modal, Form, Alert, Spinner, Row, Col } from 'react-bootstrap';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import EditButton from '@/components/ui/EditButton';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { showToast } from '@/utils/toast';
import { updateEmployee } from '@/helpers/employeeData';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const EmployeeProfileCard = ({
    employee,
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, canExport: false, isReadOnly: true },
    onRefresh,
    activeTab
}) => {
    const params = useParams();
    const employeeId = params.employeeId;

    const { loading: subPermissionsLoading, can } = useModulePermissions('employee', ['update']);
    const canUpdate = subPermissionsLoading ? false : can.update;

    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const fileInputRef = useRef(null);
    const cardRef = useRef(null);

    const [isHovered, setIsHovered] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const [photoError, setPhotoError] = useState(false);
    const [localPreview, setLocalPreview] = useState(null);
    const [photoVersion, setPhotoVersion] = useState(Date.now());

    useEffect(() => {
        setPhotoError(false);
        setLocalPreview(null);
        setPhotoVersion(Date.now());
    }, [employee?.employee_photo]);

    // Edit Modal States
    const [showEditModal, setShowEditModal] = useState(false);
    const [showViewImageModal, setShowViewImageModal] = useState(false);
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
                value: form.employee_company ? 'true' : '', // To trigger fetch when company exists
                dependsOn: 'company',
                apiKey: 'location',
                responseKey: 'locations',
                valueKey: 'id',
                labelKey: 'name',
            },
            designation: {
                value: form.employee_company ? 'true' : '',
                dependsOn: 'company',
                apiKey: 'designation',
                responseKey: 'designations',
                valueKey: 'id',
                labelKey: 'title',
            },
            department: {
                value: form.employee_company ? 'true' : '',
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
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location Not Found';
        }
        return 'Not Set';
    };

    const getSalaryLocation = () => {
        if (employee.employee_salary_location_name) return employee.employee_salary_location_name;
        if (employee.employee_salary_location && Array.isArray(locationsList)) {
            const location = locationsList.find(l => l.id && l.id.toString() === employee.employee_salary_location.toString());
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location Not Found';
        }
        return 'Not Set';
    };

    const getAppointmentLocation = () => {
        if (employee.employee_appointment_location_name) return employee.employee_appointment_location_name;
        if (employee.employee_appointment_location && Array.isArray(locationsList)) {
            const location = locationsList.find(l => l.id && l.id.toString() === employee.employee_appointment_location.toString());
            return location ? (location.location_type ? `${location.name} - ${location.location_type}` : location.name) : 'Location Not Found';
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
        if (!canUpdate) return;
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

        // Instant optimistic preview
        const objectUrl = URL.createObjectURL(file);
        setLocalPreview(objectUrl);
        setPhotoError(false);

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
            setPhotoVersion(Date.now());

            if (onRefresh) {
                await onRefresh();
            }
        } catch (error) {
            console.error('Failed to upload photo:', error);
            setLocalPreview(null);
            showToast(error.message || 'Failed to update profile photo', 'danger');
        } finally {
            setIsUploadingPhoto(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDownloadPhoto = async () => {
        if (!photoSrc) return;
        try {
            const response = await fetch(photoSrc);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            const ext = photoSrc.includes('.png') ? 'png' : 'jpg';
            a.download = `${employee.employee_id || 'employee'}_photo.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            window.open(photoSrc, '_blank');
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
    const getLocationOptions = () => locationsList.map(l => ({ value: l.id?.toString(), label: l.location_type ? `${l.name} - ${l.location_type}` : l.name }));

    const photoSrc = localPreview || (employee?.employee_photo ? `${employee.employee_photo}${employee.employee_photo.includes('?') ? '&' : '?'}v=${photoVersion}` : null);
    const hasPhoto = Boolean(photoSrc && !photoError);

    return (
        <>
            <div
                ref={cardRef}
                className="d-flex flex-column"
                style={{
                    height: '584px',
                    minHeight: '584px',
                    maxHeight: '584px',
                    borderRadius: '10px',
                    border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                    background: isDark ? '#1e293b' : '#ffffff',
                    overflow: 'hidden',
                    boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.25)' : '0 2px 8px rgba(0,0,0,0.04)'
                }}
            >
                {/* ── HEADER / AVATAR & IDENTITY ── */}
                <div
                    className="position-relative"
                    style={{
                        padding: '18px 20px',
                        background: isDark
                            ? 'linear-gradient(180deg, #1e293b 0%, #172033 100%)'
                            : 'linear-gradient(180deg, #f8faff 0%, #edf3ff 100%)',
                        borderBottom: isDark ? '1px solid #334155' : '1px solid #eef2f7',
                    }}
                >
                    {/* Edit button in top-right */}
                    {canUpdate && (
                        <div style={{ position: 'absolute', top: '12px', right: '14px', zIndex: 3 }}>
                            <EditButton
                                onClick={handleOpenEditModal}
                                label=""
                                size="xs"
                                title="Edit Profile"
                            />
                        </div>
                    )}

                    {/* Main Identity Row */}
                    <div className="d-flex align-items-center gap-2">
                        {/* Avatar on the left */}
                        <div
                            className="position-relative flex-shrink-0"
                            onMouseEnter={() => setIsHovered(true)}
                            onMouseLeave={() => setIsHovered(false)}
                            style={{ width: 120, height: 120 }}
                        >
                            <div
                                className={`rounded-circle overflow-hidden shadow-sm ${hasPhoto ? 'cursor-pointer' : canUpdate ? 'cursor-pointer' : ''}`}
                                onClick={() => {
                                    if (hasPhoto) {
                                        setShowViewImageModal(true);
                                    } else if (canUpdate) {
                                        handleAvatarClick();
                                    }
                                }}
                                title={hasPhoto ? 'Click to view photo' : canUpdate ? 'Click to upload photo' : ''}
                                style={{
                                    width: 120,
                                    height: 120,
                                    border: isDark ? '2.5px solid #334155' : '2.5px solid #ffffff',
                                    background: isDark ? '#0f172a' : '#ffffff'
                                }}
                            >
                                {hasPhoto ? (
                                    <Image
                                        key={photoSrc}
                                        src={photoSrc}
                                        alt={getEmployeeName()}
                                        width={120}
                                        height={120}
                                        style={{ objectFit: 'cover', width: '100%', height: '100%', display: 'block' }}
                                        onError={() => setPhotoError(true)}
                                        unoptimized
                                    />
                                ) : (
                                    <div
                                        className="d-flex align-items-center justify-content-center h-100 w-100 text-secondary bg-light"
                                    >
                                        <IconifyIcon icon="solar:user-broken" className="fs-52" />
                                    </div>
                                )}
                            </div>

                            {/* Hover overlay */}
                            {isHovered && hasPhoto && (
                                <div
                                    className="position-absolute top-0 start-0 w-100 h-100 rounded-circle d-flex flex-column align-items-center justify-content-center cursor-pointer"
                                    style={{
                                        background: 'rgba(15, 23, 42, 0.45)',
                                        backdropFilter: 'blur(1.5px)',
                                        zIndex: 5,
                                    }}
                                    onClick={() => setShowViewImageModal(true)}
                                    title="Click to view photo"
                                >
                                    <IconifyIcon icon="solar:eye-bold" className="text-white fs-24" />
                                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#fff', marginTop: 2, letterSpacing: '0.5px' }}>VIEW</span>
                                </div>
                            )}

                            {isHovered && !hasPhoto && canUpdate && (
                                <div
                                    className="position-absolute top-0 start-0 w-100 h-100 rounded-circle d-flex flex-column align-items-center justify-content-center cursor-pointer"
                                    style={{ background: 'rgba(0,0,0,0.5)', zIndex: 5 }}
                                    onClick={handleAvatarClick}
                                    title="Upload photo"
                                >
                                    <IconifyIcon icon="solar:camera-add-bold" className="text-white fs-24" />
                                    <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>UPLOAD</span>
                                </div>
                            )}


                            {/* Camera badge */}
                            {canUpdate && (
                                <button
                                    type="button"
                                    className="position-absolute bottom-0 end-0 rounded-circle shadow-sm border d-flex align-items-center justify-content-center p-0"
                                    style={{
                                        width: 30,
                                        height: 30,
                                        zIndex: 6,
                                        cursor: 'pointer',
                                        backgroundColor: isDark ? '#1e293b' : '#ffffff',
                                        borderColor: isDark ? '#475569' : '#e2e8f0',
                                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'scale(1.15)';
                                        e.currentTarget.style.boxShadow = '0 4px 10px rgba(0,0,0,0.18)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'scale(1)';
                                        e.currentTarget.style.boxShadow = '';
                                    }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleAvatarClick();
                                    }}
                                    title="Change Photo"
                                    aria-label="Change Photo"
                                    disabled={isUploadingPhoto}
                                >
                                    {isUploadingPhoto ? (
                                        <Spinner animation="border" style={{ width: 12, height: 12, borderWidth: '2px' }} />
                                    ) : (
                                        <IconifyIcon icon="solar:camera-bold" className="fs-15 text-primary" />
                                    )}
                                </button>
                            )}
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />
                        </div>

                        {/* Text on the right (with clean left padding and spacing) */}
                        <div className="d-flex flex-column justify-content-center min-w-0 flex-grow-1 ps-2">
                            {/* Name */}
                            <h4 className="fw-bold text-dark fs-16 mb-1 text-truncate" title={getEmployeeName()}>
                                {getEmployeeName()}
                            </h4>

                            {/* Role · Department */}
                            <p className="text-muted fs-12 mb-2.5 text-truncate" title={`${getDesignationName()} ${getDepartmentName() !== 'Not Assigned' ? `· ${getDepartmentName()}` : ''}`}>
                                {getDesignationName()}
                                {getDepartmentName() !== 'Not Assigned' && (
                                    <span> &middot; {getDepartmentName()}</span>
                                )}
                            </p>

                            {/* Status + ID pills */}
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                                <StatusBadge value={employee.employee_status} />
                                <span className="badge bg-light text-secondary border font-monospace fs-11 px-2.5 py-1">
                                    #{employee.employee_id}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── INFO BODY ── */}
                <div
                    className="py-1 border-top flex-grow-1 d-flex flex-column"
                    style={{
                        borderColor: isDark ? '#334155' : '#f1f5f9',
                        background: isDark ? '#1e293b' : '#fafafa'
                    }}
                >
                    <div className="d-flex flex-column py-1 flex-grow-1 justify-content-between">
                        {[
                            { label: 'Company', value: getCompanyName(), icon: 'solar:buildings-2-broken' },
                            { label: 'Department', value: getDepartmentName(), icon: 'solar:users-group-rounded-broken' },
                            { label: 'Designation', value: getDesignationName(), icon: 'solar:user-speak-broken' },
                            { label: 'Work Location', value: getWorkingLocation(), icon: 'solar:map-point-broken' },
                            { label: 'Appt. Location', value: getAppointmentLocation(), icon: 'solar:routing-broken' },
                            { label: 'Salary Location', value: getSalaryLocation(), icon: 'solar:wallet-money-broken' },
                            { label: 'Hiring Date', value: formatDate(employee.employee_hiring_date), icon: 'solar:calendar-date-broken' },
                            { label: 'Joining Date', value: formatDate(employee.employee_joining_date), icon: 'solar:calendar-add-broken' },
                        ].map((item, index, arr) => (
                            <div
                                key={item.label}
                                className={`d-flex justify-content-between align-items-center flex-grow-1 ${index < arr.length - 1 ? 'border-bottom' : ''}`}
                                style={{
                                    padding: '11px 20px',
                                    borderColor: isDark ? '#334155' : '#f1f5f9'
                                }}
                            >
                                <div className="d-flex align-items-center gap-2">
                                    <IconifyIcon icon={item.icon} className="fs-15 text-muted flex-shrink-0" />
                                    <span className="text-muted fs-12 fw-medium">{item.label}</span>
                                </div>
                                <span
                                    className="fw-semibold text-dark fs-12 text-end text-truncate ms-2"
                                    style={{ maxWidth: '55%' }}
                                    title={item.value}
                                >
                                    {item.value || '—'}
                                </span>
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
                                        options={companiesList}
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
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13">Department</Form.Label>
                                    <UniversalSearchableDropdown
                                        options={departmentsList}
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
                                    />
                                </Form.Group>
                            </Col>

                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold text-dark fs-13">Designation</Form.Label>
                                    <UniversalSearchableDropdown
                                        options={designationsList}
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

            {/* View Employee Photo Modal */}
            <Modal
                show={showViewImageModal}
                onHide={() => setShowViewImageModal(false)}
                centered
                size="md"
                contentClassName={isDark ? 'bg-dark text-light border-secondary' : ''}
            >
                <Modal.Header closeButton closeVariant={isDark ? 'white' : undefined} className="border-0 pb-0">
                    <Modal.Title className="fs-15 fw-bold d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-20" />
                        <span>{getEmployeeName()}</span>
                        {employee.employee_id && (
                            <span className="badge bg-light text-secondary border font-monospace fs-11 px-2 py-0.5 ms-1">
                                #{employee.employee_id}
                            </span>
                        )}
                    </Modal.Title>
                </Modal.Header>
                <Modal.Body className="pt-3 pb-3 text-center">
                    {/* Photo Container */}
                    <div
                        className="position-relative mx-auto rounded-3 overflow-hidden d-flex align-items-center justify-content-center"
                        style={{
                            backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                            border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                            minHeight: '280px',
                            maxHeight: '65vh',
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
                        }}
                    >
                        {photoSrc && (
                            <img
                                src={photoSrc}
                                alt={getEmployeeName()}
                                style={{
                                    maxWidth: '100%',
                                    maxHeight: '65vh',
                                    objectFit: 'contain',
                                    display: 'block',
                                    borderRadius: '6px',
                                }}
                            />
                        )}
                    </div>

                    {/* Subtitle / Employee Info */}
                    <div className="mt-3 text-muted fs-12 d-flex justify-content-center align-items-center gap-2 flex-wrap">
                        <span>{getDesignationName()}</span>
                        {getDepartmentName() !== 'Not Assigned' && (
                            <>
                                <span>&middot;</span>
                                <span>{getDepartmentName()}</span>
                            </>
                        )}
                        {getCompanyName() && (
                            <>
                                <span>&middot;</span>
                                <span>{getCompanyName()}</span>
                            </>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer className="border-0 pt-0 d-flex justify-content-between">
                    <div className="d-flex gap-2">
                        {photoSrc && (
                            <>
                                <AppButton
                                    variant="outline-secondary"
                                    size="sm"
                                    icon="solar:arrow-right-up-broken"
                                    onClick={() => window.open(photoSrc, '_blank')}
                                    title="Open photo in full tab"
                                >
                                    Full Size
                                </AppButton>
                                <AppButton
                                    variant="outline-secondary"
                                    size="sm"
                                    icon="solar:download-minimalistic-broken"
                                    onClick={handleDownloadPhoto}
                                    title="Download photo"
                                >
                                    Download
                                </AppButton>
                            </>
                        )}
                    </div>
                    <div className="d-flex gap-2">
                        {canUpdate && (
                            <AppButton
                                variant="soft-primary"
                                size="sm"
                                icon="solar:camera-bold"
                                onClick={() => {
                                    setShowViewImageModal(false);
                                    handleAvatarClick();
                                }}
                            >
                                Change Photo
                            </AppButton>
                        )}
                        <AppButton
                            variant="light"
                            size="sm"
                            onClick={() => setShowViewImageModal(false)}
                        >
                            Close
                        </AppButton>
                    </div>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default EmployeeProfileCard;