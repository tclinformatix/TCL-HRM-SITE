'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import CardEditActions from '@/components/ui/CardEditActions';
import useModulePermissions from '@/hooks/useModulePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const CertificateUploadItem = ({
    cert,
    currentUrl,
    selectedFile,
    onFileSelect,
    onFileRemove,
    disabled,
    isDark
}) => {
    const fileInputRef = useRef(null);
    const [isDragOver, setIsDragOver] = useState(false);

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);
        if (disabled) return;
        const files = e.dataTransfer?.files;
        if (files && files.length > 0) {
            onFileSelect(files[0]);
        }
    };

    const formatSize = (bytes) => {
        if (!bytes) return '';
        const kb = bytes / 1024;
        if (kb < 1024) return `${kb.toFixed(1)} KB`;
        return `${(kb / 1024).toFixed(1)} MB`;
    };

    return (
        <div
            style={{
                borderRadius: '10px',
                border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                background: isDark ? '#1e293b' : '#ffffff',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.2)' : '0 1px 3px rgba(0,0,0,0.05)',
                transition: 'border-color 0.2s, box-shadow 0.2s'
            }}
        >
            {/* Header: Title + Current file badge */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2">
                    <div
                        style={{
                            width: 28,
                            height: 28,
                            borderRadius: '7px',
                            background: isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff',
                            color: '#3b82f6',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}
                    >
                        <IconifyIcon icon="solar:diploma-bold-duotone" className="fs-16" />
                    </div>
                    <span style={{ fontWeight: 600, fontSize: '0.825rem', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                        {cert.label}
                    </span>
                </div>

                {currentUrl && (
                    <a
                        href={currentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '0.725rem',
                            fontWeight: 600,
                            textDecoration: 'none',
                            background: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ecfdf5',
                            color: '#10b981',
                            border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.25)' : '#a7f3d0'}`
                        }}
                    >
                        <IconifyIcon icon="solar:eye-bold" className="fs-13" />
                        <span>View Current</span>
                    </a>
                )}
            </div>

            {/* Hidden Input */}
            <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept=".pdf,.jpg,.jpeg,.png"
                disabled={disabled}
                onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                        onFileSelect(e.target.files[0]);
                    }
                }}
            />

            {/* Selected File State */}
            {selectedFile ? (
                <div
                    style={{
                        borderRadius: '8px',
                        padding: '10px 12px',
                        background: isDark ? 'rgba(16, 185, 129, 0.08)' : '#f0fdf4',
                        border: `1px solid ${isDark ? 'rgba(16, 185, 129, 0.3)' : '#86efac'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10
                    }}
                >
                    <div className="d-flex align-items-center gap-2 overflow-hidden" style={{ minWidth: 0 }}>
                        <IconifyIcon icon="solar:file-check-bold-duotone" className="text-success fs-18 flex-shrink-0" />
                        <div style={{ minWidth: 0 }}>
                            <div
                                style={{
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    color: isDark ? '#f1f5f9' : '#0f172a',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                }}
                            >
                                {selectedFile.name}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: isDark ? '#94a3b8' : '#64748b' }}>
                                {formatSize(selectedFile.size)} • Ready to upload
                            </div>
                        </div>
                    </div>

                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={disabled}
                            style={{
                                border: 'none',
                                background: 'transparent',
                                color: isDark ? '#93c5fd' : '#2563eb',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                padding: '4px 8px',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Change
                        </button>
                        <button
                            type="button"
                            onClick={onFileRemove}
                            disabled={disabled}
                            style={{
                                border: 'none',
                                background: 'transparent',
                                color: '#ef4444',
                                padding: '4px',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center'
                            }}
                            title="Remove file"
                        >
                            <IconifyIcon icon="solar:trash-bin-trash-bold" className="fs-16" />
                        </button>
                    </div>
                </div>
            ) : (
                /* Empty / Dropzone State */
                <div
                    onClick={() => !disabled && fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    style={{
                        borderRadius: '8px',
                        border: `1.5px dashed ${isDragOver ? '#3b82f6' : (isDark ? '#334155' : '#cbd5e1')}`,
                        background: isDragOver
                            ? (isDark ? 'rgba(59, 130, 246, 0.15)' : '#eff6ff')
                            : (isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc'),
                        padding: '12px 14px',
                        textAlign: 'center',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        transition: 'all 0.15s ease-in-out',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 3
                    }}
                >
                    <IconifyIcon
                        icon="solar:cloud-upload-bold-duotone"
                        className={isDragOver ? 'text-primary' : 'text-secondary'}
                        style={{ fontSize: '1.4rem' }}
                    />
                    <div style={{ fontSize: '0.775rem', fontWeight: 600, color: isDark ? '#e2e8f0' : '#334155' }}>
                        <span>Click to browse</span> or drop file here
                    </div>
                    <div style={{ fontSize: '0.675rem', color: isDark ? '#64748b' : '#94a3b8' }}>
                        PDF, JPG, JPEG, PNG (Max 10MB)
                    </div>
                </div>
            )}
        </div>
    );
};

const EducationTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, can } = useModulePermissions('employee', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']);

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : (can.view || parentPermissions?.canView !== false),
        canCreate: subPermissionsLoading ? false : (can.create || parentPermissions?.canCreate),
        canUpdate: subPermissionsLoading ? false : (can.update || parentPermissions?.canUpdate),
        canDelete: subPermissionsLoading ? false : (can.delete || parentPermissions?.canDelete),
        canAuditView: subPermissionsLoading ? false : (can.auditView || parentPermissions?.canAuditView),
        canAuditViewModel: subPermissionsLoading ? false : (can.auditViewModel || parentPermissions?.canAuditViewModel)
    };

    const [isEditingEducation, setIsEditingEducation] = useState(false);
    const [submittingEducation, setSubmittingEducation] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [eduUtils, setEduUtils] = useState(null);
    const [loadingUtils, setLoadingUtils] = useState(false);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            setLoadingUtils(true);
            try {
                const data = await employeeDetailAPI.getEducationalDetailsUtils();
                if (isMounted) {
                    setEduUtils(data || {});
                }
            } catch (err) {
                console.error('[EducationTab] Failed to fetch educational utils:', err);
            } finally {
                if (isMounted) {
                    setLoadingUtils(false);
                }
            }
        })();
        return () => {
            isMounted = false;
        };
    }, []);

    const degreeOptions = useMemo(() => {
        const choices = eduUtils?.educational_qualification_choice;
        if (!choices) return [];
        if (Array.isArray(choices)) {
            return choices.map(opt => typeof opt === 'object' ? opt : { value: opt, label: opt });
        }
        return Object.entries(choices).map(([key, val]) => ({
            value: key,
            label: typeof val === 'string' ? val : (val?.label || key)
        }));
    }, [eduUtils]);

    const certFields = useMemo(() => {
        return degreeOptions.map(deg => ({
            key: `employee_${deg.value.toLowerCase()}_certificate`,
            label: deg.value === 'Bachelor' ? 'Bachelor/Undergrad Certificate' :
                   deg.value === 'Master' ? 'Master/Postgrad Certificate' :
                   `${deg.label || deg.value} Certificate`
        }));
    }, [degreeOptions]);

    const [educationForm, setEducationForm] = useState({
        employee_highest_achieved_degree: '',
        employee_highest_achieving_institution_name: ''
    });

    const [certificateFiles, setCertificateFiles] = useState({});

    if (!employee) return null;

    const handleStartEditEducation = () => {
        const info = employee.educational_information || {};
        setEducationForm({
            employee_highest_achieved_degree: info.employee_highest_achieved_degree || degreeOptions[0]?.value || '',
            employee_highest_achieving_institution_name: info.employee_highest_achieving_institution_name || ''
        });
        setCertificateFiles({});
        setIsEditingEducation(true);
    };

    const handleCancelEditEducation = () => {
        setIsEditingEducation(false);
    };

    const handleFileChange = (fieldKey, file) => {
        setCertificateFiles(prev => ({
            ...prev,
            [fieldKey]: file
        }));
    };

    const handleSaveEducation = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingEducation(true);

        try {
            const hasEduInfo = !!employee.educational_information;

            if (!educationForm.employee_highest_achieving_institution_name?.trim()) {
                throw new Error('Institution name is required.');
            }

            const formData = new FormData();
            formData.append('employee_highest_achieved_degree', educationForm.employee_highest_achieved_degree);
            formData.append('employee_highest_achieving_institution_name', educationForm.employee_highest_achieving_institution_name);

            // Append certificate files
            Object.entries(certificateFiles).forEach(([key, file]) => {
                if (file) {
                    formData.append(key, file);
                }
            });

            if (hasEduInfo) {
                await employeeDetailAPI.updateEducationalDetails(employee.employee_id, formData);
            } else {
                formData.append('employee_id', employee.employee_id || employee.id);
                await employeeDetailAPI.createEducationalDetails(formData);
            }

            showToast('Educational information updated successfully', 'success');
            setIsEditingEducation(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving education info:', err);
            showToast(err.message || 'Failed to save educational information', 'danger');
        } finally {
            setSubmittingEducation(false);
        }
    };

    const getCertificateLink = (fieldKey) => {
        const info = employee.educational_information || {};
        const url = info[`${fieldKey}_url`] || info[fieldKey];
        if (url) {
            return (
                <a href={url} target="_blank" rel="noopener noreferrer" className="ms-2 small text-success text-decoration-underline fw-medium">
                    View Current
                </a>
            );
        }
        return null;
    };

    const renderEducationHeaderActions = () => {
        return (
            <CardEditActions
                isEditing={isEditingEducation}
                onEdit={handleStartEditEducation}
                onCancel={handleCancelEditEducation}
                onSave={handleSaveEducation}
                submitting={submittingEducation}
                canUpdate={uiPermissions.canUpdate}
                canCreate={uiPermissions.canCreate}
                hasData={!!employee.educational_information}
                editLabel="Edit Info"
                addLabel="Add Info"
                extraActions={
                    <>
                        {uiPermissions.canAuditView && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowRecordHistoryModal(true)}
                                label="Educational Information History"
                                type="button"
                            />
                        )}
                        {uiPermissions.canAuditViewModel && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowModelHistoryModal(true)}
                                label="Audit History"
                                type="button"
                            />
                        )}
                    </>
                }
            />
        );
    };

    const renderEducationEditForm = () => {
        const eduInfo = employee.educational_information || {};

        return (
            <Form onSubmit={handleSaveEducation}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Highest Degree *</Form.Label>
                            <UniversalSearchableDropdown
                                options={degreeOptions}
                                value={educationForm.employee_highest_achieved_degree}
                                onChange={(e) => setEducationForm(prev => ({ ...prev, employee_highest_achieved_degree: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Highest Degree"
                                isClearable={false}
                                disabled={submittingEducation || loadingUtils}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Institution Name *</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Institution Name"
                                value={educationForm.employee_highest_achieving_institution_name}
                                onChange={(e) => setEducationForm(prev => ({ ...prev, employee_highest_achieving_institution_name: e.target.value }))}
                                required
                                disabled={submittingEducation}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <div className="mt-3">
                            <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-secondary border-opacity-10">
                                <div>
                                    <h6 className="fw-semibold text-primary mb-1 fs-13 d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:diploma-bold-duotone" className="fs-18" />
                                        <span>Upload Degree Certificates</span>
                                    </h6>
                                    <span className="text-muted fs-12">
                                        Upload certified PDF documents or high-quality image scans for the achieved degrees.
                                    </span>
                                </div>
                            </div>
                            <Row className="g-3">
                                {certFields.map(cert => {
                                    const currentUrl = eduInfo[`${cert.key}_url`] || eduInfo[cert.key];
                                    const selectedFile = certificateFiles[cert.key];

                                    return (
                                        <Col md={6} key={cert.key}>
                                            <CertificateUploadItem
                                                cert={cert}
                                                currentUrl={currentUrl}
                                                selectedFile={selectedFile}
                                                onFileSelect={(file) => handleFileChange(cert.key, file)}
                                                onFileRemove={() => handleFileChange(cert.key, null)}
                                                disabled={submittingEducation}
                                                isDark={isDark}
                                            />
                                        </Col>
                                    );
                                })}
                            </Row>
                        </div>
                    </Col>
                </Row>
            </Form>
        );
    };

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view educational details.
            </Alert>
        );
    }

    return (
        <div style={{
            borderRadius: '8px',
            border: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
            background: isDark ? '#1e293b' : '#ffffff',
            overflow: 'hidden',
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark ? '#1e293b' : '#fafafa',
                borderBottom: isDark ? '1px solid #334155' : '1px solid #e5e7eb',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:square-academic-cap-broken" className="fs-17 text-secondary" />
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: isDark ? '#f1f5f9' : '#111827' }}>
                        Educational Qualifications
                    </span>
                </div>
                {renderEducationHeaderActions()}
            </div>

            {isEditingEducation ? (
                <div className="p-3">
                    {renderEducationEditForm()}
                </div>
            ) : (
                employee.educational_information ? (
                    <div style={{ padding: '16px 18px' }}>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px',
                            marginBottom: '16px'
                        }}>
                            {[
                                { label: 'Highest Degree', value: employee.educational_information.employee_highest_achieved_degree_display || employee.educational_information.employee_highest_achieved_degree },
                                { label: 'Institution Name', value: employee.educational_information.employee_highest_achieving_institution_name }
                            ].map((f, i) => (
                                <div key={i}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        {f.label}
                                    </div>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#f8fafc' : '#1e293b' }}>
                                        {f.value || <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Available Certificates */}
                        <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '12px' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
                                Available Certificates
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                {certFields.map(cert => {
                                    const fileUrl = employee.educational_information[`${cert.key}_url`] || employee.educational_information[cert.key];
                                    if (fileUrl) {
                                        return (
                                            <a
                                                key={cert.key}
                                                href={fileUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{
                                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                                    padding: '5px 12px', borderRadius: '8px',
                                                    background: isDark ? 'rgba(34,197,94,0.12)' : '#ecfdf5',
                                                    color: '#10b981', border: isDark ? '1px solid rgba(34,197,94,0.25)' : '1px solid #a7f3d0',
                                                    fontSize: '0.75rem', fontWeight: 700, textDecoration: 'none'
                                                }}
                                            >
                                                <IconifyIcon icon="solar:document-bold-duotone" style={{ fontSize: '0.9rem' }} />
                                                {cert.label}
                                            </a>
                                        );
                                    }
                                    return null;
                                })}
                                {!certFields.some(cert => employee.educational_information[`${cert.key}_url`] || employee.educational_information[cert.key]) && (
                                    <span style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b' }}>No certificates uploaded</span>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Educational information has not been provided for this employee.
                        </Alert>
                    </div>
                )
            )}

            {/* Education Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getEducationalDetailsHistory(employee.employee_id)}
                    modelName="Educational Information"
                />
            )}

            {/* Global Education History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getEducationalDetailsModelHistory()}
                    modelName="Educational Information"
                />
            )}
        </div>
    );
};

export default EducationTab;
