'use client';

import { guideAnchor } from '@/guidance/anchor';

import React, { useState, useRef, useEffect } from 'react';
import { Spinner } from 'react-bootstrap';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import StatusBadge from '@/components/ui/StatusBadge';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';
import { updateEmployee } from '@/helpers/employeeData';
import { useFeaturePermissions } from '@/core';
import { useLayoutContext } from '@/context/useLayoutContext';
import EmployeePhotoModal from '../modals/EmployeePhotoModal';

const EmployeeProfileCard = ({
    employee,
    uiPermissions = { canView: false, canUpdate: false, canDelete: false, canExport: false, isReadOnly: true },
    onRefresh,
    activeTab
}) => {
    const params = useParams();
    const employeeId = params.employeeId;

    const { loading: subPermissionsLoading, can } = useFeaturePermissions('employee', ['update']);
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

    // Modal States
    const [showViewImageModal, setShowViewImageModal] = useState(false);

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
                return 'bg-dark bg-opacity-10 text-body border border-dark border-opacity-25';
            default:
                return 'bg-body-tertiary text-body border';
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
        return employee.employee_company_name || (typeof employee.employee_company === 'object' ? employee.employee_company?.name : null) || 'Not Assigned';
    };

    const getDepartmentName = () => {
        return employee.employee_department_name || (typeof employee.employee_department === 'object' ? employee.employee_department?.name : null) || 'Not Assigned';
    };

    const getDesignationName = () => {
        return employee.employee_designation_name || (typeof employee.employee_designation === 'object' ? employee.employee_designation?.title : null) || 'Not Assigned';
    };

    const getWorkingLocation = () => {
        return employee.employee_working_location_name || (typeof employee.employee_working_location === 'object' ? employee.employee_working_location?.name : null) || 'Not Set';
    };

    const getSalaryLocation = () => {
        return employee.employee_salary_location_name || (typeof employee.employee_salary_location === 'object' ? employee.employee_salary_location?.name : null) || 'Not Set';
    };

    const getAppointmentLocation = () => {
        return employee.employee_appointment_location_name || (typeof employee.employee_appointment_location === 'object' ? employee.employee_appointment_location?.name : null) || 'Not Set';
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



    // A signed R2 URL must not be modified: its signature covers the whole query
    // string, so an extra `v=` makes R2 answer 403. Each API response already
    // carries a freshly signed URL, so it needs no cache-buster.
    const withVersion = (url) =>
        !url ? null
        : url.includes('X-Amz-Signature') ? url
        : `${url}${url.includes('?') ? '&' : '?'}v=${photoVersion}`;
    const photoSrc = localPreview || withVersion(employee?.employee_photo);
    const hasPhoto = Boolean(photoSrc && !photoError);

    return (
        <>
            <div
                ref={cardRef}
                {...guideAnchor('employee/detail.profile')}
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
                                        className="d-flex align-items-center justify-content-center h-100 w-100 text-secondary bg-body-tertiary"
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
                                    {...guideAnchor('employee/detail.photo')}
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
                            <h4 className="fw-bold text-body fs-16 mb-1 text-truncate" title={getEmployeeName()}>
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
                                <span className="badge bg-body-tertiary text-secondary border font-monospace fs-11 px-2.5 py-1">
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
                            { label: 'Salary', value: employee?.employee_salary_amount !== undefined && employee?.employee_salary_amount !== null ? formatCurrency(employee.employee_salary_amount) : '—', icon: 'solar:dollar-minimalistic-broken' },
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
                                    className="fw-semibold text-body fs-12 text-end text-truncate ms-2"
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

            {/* View Employee Photo Modal */}
            <EmployeePhotoModal
                show={showViewImageModal}
                onHide={() => setShowViewImageModal(false)}
                photoSrc={photoSrc}
                employeeName={getEmployeeName()}
                employeeId={employee?.employee_id}
                designationName={getDesignationName()}
                departmentName={getDepartmentName()}
                companyName={getCompanyName()}
                canUpdate={canUpdate}
                onChangePhoto={handleAvatarClick}
                isDark={isDark}
            />
        </>
    );
};

export default EmployeeProfileCard;