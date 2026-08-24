'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { employeeApi } from '../../employee-list/utils/employeeApi';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';

const EducationTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-educational-information': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-educational-information', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-educational-information', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-educational-information', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-educational-information', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-educational-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-educational-information', 'audit-view-model')
    };

    const [isEditingEducation, setIsEditingEducation] = useState(false);
    const [submittingEducation, setSubmittingEducation] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [educationForm, setEducationForm] = useState({
        employee_highest_achieved_degree: 'Bachelor',
        employee_highest_achieving_institution_name: ''
    });

    const [certificateFiles, setCertificateFiles] = useState({
        employee_psc_certificate: null,
        employee_jsc_certificate: null,
        employee_ssc_certificate: null,
        employee_hsc_certificate: null,
        employee_diploma_certificate: null,
        employee_bachelor_certificate: null,
        employee_master_certificate: null,
        employee_phd_certificate: null
    });

    if (!employee) return null;

    const degreeChoices = ['PSC', 'JSC', 'SSC', 'HSC', 'Diploma', 'Bachelor', 'Master', 'PhD'];

    const certFields = [
        { key: 'employee_psc_certificate', label: 'PSC Certificate' },
        { key: 'employee_jsc_certificate', label: 'JSC Certificate' },
        { key: 'employee_ssc_certificate', label: 'SSC Certificate' },
        { key: 'employee_hsc_certificate', label: 'HSC Certificate' },
        { key: 'employee_diploma_certificate', label: 'Diploma Certificate' },
        { key: 'employee_bachelor_certificate', label: 'Bachelor/Undergrad Certificate' },
        { key: 'employee_master_certificate', label: 'Master/Postgrad Certificate' },
        { key: 'employee_phd_certificate', label: 'PhD Certificate' }
    ];

    const handleStartEditEducation = () => {
        const info = employee.educational_information || {};
        setEducationForm({
            employee_highest_achieved_degree: info.employee_highest_achieved_degree || 'Bachelor',
            employee_highest_achieving_institution_name: info.employee_highest_achieving_institution_name || ''
        });
        setCertificateFiles({
            employee_psc_certificate: null,
            employee_jsc_certificate: null,
            employee_ssc_certificate: null,
            employee_hsc_certificate: null,
            employee_diploma_certificate: null,
            employee_bachelor_certificate: null,
            employee_master_certificate: null,
            employee_phd_certificate: null
        });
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
            <div className="d-flex gap-2 align-items-center">
                {!isEditingEducation && uiPermissions.canAuditView && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowRecordHistoryModal(true)}
                        label="Educational Information History"
                        type="button"
                    />
                )}
                {!isEditingEducation && uiPermissions.canAuditViewModel && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowModelHistoryModal(true)}
                        label="Audit History"
                        type="button"
                    />
                )}
                {isEditingEducation ? (
                    <div className="d-flex gap-2">
                        <AppButton
                            variant="soft-danger"
                            size="xs"
                            onClick={handleCancelEditEducation}
                            disabled={submittingEducation}
                            icon="solar:close-circle-broken"
                            className="px-2.5 fw-semibold rounded-2"
                            style={{ height: '30px', fontSize: '0.78rem' }}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            size="xs"
                            onClick={handleSaveEducation}
                            disabled={submittingEducation}
                            loading={submittingEducation}
                            icon="solar:diskette-bold"
                            className="px-3 fw-semibold rounded-2"
                            style={{
                                height: '30px',
                                fontSize: '0.78rem',
                                background: 'linear-gradient(135deg, #1e3a8a 0%, #3b5bdb 100%)',
                                borderColor: '#1e3a8a',
                                boxShadow: '0 2px 6px rgba(30, 58, 138, 0.25)'
                            }}
                        >
                            Save
                        </AppButton>
                    </div>
                ) : (
                    (() => {
                        const hasEduInfo = !!employee.educational_information;
                        const canAction = hasEduInfo ? uiPermissions.canUpdate : (uiPermissions.canCreate || uiPermissions.canUpdate);
                        return canAction && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleStartEditEducation}
                                icon={hasEduInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
                            >
                                {hasEduInfo ? 'Edit Info' : 'Add Info'}
                            </AppButton>
                        );
                    })()
                )}
            </div>
        );
    };

    const renderEducationEditForm = () => {
        return (
            <Form onSubmit={handleSaveEducation}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Highest Degree *</Form.Label>
                            <UniversalSearchableDropdown
                                options={degreeChoices.map(degree => ({ value: degree, label: degree }))}
                                value={educationForm.employee_highest_achieved_degree}
                                onChange={(e) => setEducationForm(prev => ({ ...prev, employee_highest_achieved_degree: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Highest Degree"
                                isClearable={false}
                                disabled={submittingEducation}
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
                            <h6 className="fw-semibold text-primary mb-2 fs-13 d-flex align-items-center">
                                <IconifyIcon icon="solar:cloud-upload-broken" className="me-2" />
                                Upload Certificates
                            </h6>
                            <Row className="gy-2">
                                {certFields.map(cert => (
                                    <Col md={6} key={cert.key}>
                                        <div className="border rounded p-2 bg-light bg-opacity-50">
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <Form.Label className="fw-semibold text-dark fs-12 mb-0">
                                                    {cert.label}
                                                </Form.Label>
                                                {getCertificateLink(cert.key)}
                                            </div>
                                            <Form.Control
                                                type="file"
                                                size="sm"
                                                accept=".pdf,.jpg,.jpeg,.png"
                                                onChange={(e) => handleFileChange(cert.key, e.target.files[0] || null)}
                                                disabled={submittingEducation}
                                            />
                                        </div>
                                    </Col>
                                ))}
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
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #4f46e5',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(79,70,229,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #1c1d3b 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #eef2ff 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:square-academic-cap-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#a5b4fc' : '#3730a3', letterSpacing: '-0.1px' }}>
                        Educational Information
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
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        {f.label}
                                    </div>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b' }}>
                                        {f.value || '—'}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Available Certificates */}
                        <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '12px' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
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
                                    <span style={{ fontSize: '0.8rem', color: isDark ? '#64748b' : '#94a3b8' }}>No certificates uploaded</span>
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
                    fetchData={() => employeeApi.getEducationalInfoHistory(employee.employee_id)}
                    modelName="Educational Information"
                />
            )}

            {/* Global Education History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeApi.getEducationalInfoHistory()}
                    modelName="Employee"
                />
            )}
        </div>
    );
};

export default EducationTab;
