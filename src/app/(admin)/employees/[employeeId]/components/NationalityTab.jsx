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

const NationalityTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-nationality-information': ['view', 'update', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-nationality-information', 'view'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-nationality-information', 'update'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-nationality-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-nationality-information', 'audit-view-model')
    };

    const [isEditingNationality, setIsEditingNationality] = useState(false);
    const [submittingNationality, setSubmittingNationality] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [nationalityForm, setNationalityForm] = useState({
        employee_nationality: 'Bangladeshi',
        employee_national_id: '',
        employee_passport_number: '',
        employe_ssn: ''
    });

    const [documentFiles, setDocumentFiles] = useState({
        employee_national_id_scanned_copy: null,
        employee_passport_scanned_copy: null,
        employee_other_nationality_document: null
    });

    if (!employee) return null;

    const nationalityChoices = [
        'Bangladeshi',
        'Indian',
        'Emirati',
        'Nepali',
        'Bhutanese',
        'Sri Lankan',
        'Pakistani',
        'Afghani',
        'Other'
    ];

    const handleStartEditNationality = () => {
        const info = employee.nationality_information || {};
        setNationalityForm({
            employee_nationality: info.employee_nationality || 'Bangladeshi',
            employee_national_id: info.employee_national_id || '',
            employee_passport_number: info.employee_passport_number || '',
            employe_ssn: info.employe_ssn || ''
        });
        setDocumentFiles({
            employee_national_id_scanned_copy: null,
            employee_passport_scanned_copy: null,
            employee_other_nationality_document: null
        });
        setIsEditingNationality(true);
    };

    const handleCancelEditNationality = () => {
        setIsEditingNationality(false);
    };

    const handleFileChange = (fieldKey, file) => {
        setDocumentFiles(prev => ({
            ...prev,
            [fieldKey]: file
        }));
    };

    const handleSaveNationality = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingNationality(true);

        try {
            const hasNatInfo = !!employee.nationality_information;
            
            const hasIdent = nationalityForm.employee_national_id?.trim() ||
                             nationalityForm.employee_passport_number?.trim() ||
                             nationalityForm.employe_ssn?.trim();

            if (!hasIdent) {
                throw new Error('At least one identifier (National ID, Passport, or SSN) is required.');
            }

            // Bangladeshi National ID validation
            if (nationalityForm.employee_nationality === 'Bangladeshi' && nationalityForm.employee_national_id?.trim()) {
                const len = nationalityForm.employee_national_id.trim().length;
                if (len !== 10 && len !== 13 && len !== 17) {
                    throw new Error('Bangladeshi National ID must be 10, 13, or 17 digits long.');
                }
                if (!/^\d+$/.test(nationalityForm.employee_national_id.trim())) {
                    throw new Error('National ID must contain digits only.');
                }
            }

            // Passport validation
            if (nationalityForm.employee_passport_number?.trim()) {
                const passportRegex = /^[A-Z0-9]{6,30}$/;
                if (!passportRegex.test(nationalityForm.employee_passport_number.trim().toUpperCase())) {
                    throw new Error('Passport number must be alphanumeric (6 to 30 characters).');
                }
            }

            // Check if file is uploaded without corresponding text identifier
            if (documentFiles.employee_national_id_scanned_copy && !nationalityForm.employee_national_id?.trim()) {
                throw new Error('National ID number is required to upload a National ID scanned copy.');
            }

            if (documentFiles.employee_passport_scanned_copy && !nationalityForm.employee_passport_number?.trim()) {
                throw new Error('Passport number is required to upload a Passport scanned copy.');
            }

            const formData = new FormData();
            formData.append('employee_nationality', nationalityForm.employee_nationality);
            formData.append('employee_national_id', nationalityForm.employee_national_id || '');
            formData.append('employee_passport_number', nationalityForm.employee_passport_number?.toUpperCase() || '');
            formData.append('employe_ssn', nationalityForm.employe_ssn || '');

            // Append document files
            Object.entries(documentFiles).forEach(([key, file]) => {
                if (file) {
                    formData.append(key, file);
                }
            });

            if (hasNatInfo) {
                await employeeDetailAPI.updateNationalityDetails(employee.employee_id, formData);
            } else {
                formData.append('employee_id', employee.employee_id || employee.id);
                await employeeDetailAPI.createNationalityDetails(formData);
            }

            showToast('Nationality information updated successfully', 'success');
            setIsEditingNationality(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving nationality info:', err);
            showToast(err.message || 'Failed to save nationality information', 'danger');
        } finally {
            setSubmittingNationality(false);
        }
    };

    const getDocumentLink = (fieldKey) => {
        const info = employee.nationality_information || {};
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

    const renderNationalityHeaderActions = () => {
        return (
            <div className="d-flex gap-2 align-items-center">
                {!isEditingNationality && uiPermissions.canAuditView && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowRecordHistoryModal(true)}
                        label="Nationality & ID History"
                        type="button"
                    />
                )}
                {!isEditingNationality && uiPermissions.canAuditViewModel && (
                    <HistoryButton
                        variant="outline-secondary"
                        size="xs"
                        onClick={() => setShowModelHistoryModal(true)}
                        label="Audit History"
                        type="button"
                    />
                )}
                {isEditingNationality ? (
                    <div className="d-flex gap-2">
                        <AppButton
                            variant="soft-danger"
                            size="xs"
                            onClick={handleCancelEditNationality}
                            disabled={submittingNationality}
                            icon="solar:close-circle-broken"
                            className="px-2.5 fw-semibold rounded-2"
                            style={{ height: '30px', fontSize: '0.78rem' }}
                        >
                            Cancel
                        </AppButton>
                        <AppButton
                            variant="primary"
                            size="xs"
                            onClick={handleSaveNationality}
                            disabled={submittingNationality}
                            loading={submittingNationality}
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
                        const hasNatInfo = !!employee.nationality_information;
                        const canAction = hasNatInfo ? uiPermissions.canUpdate : (uiPermissions.canCreate || uiPermissions.canUpdate);
                        return canAction && (
                            <AppButton
                                variant="outline-primary"
                                size="xs"
                                onClick={handleStartEditNationality}
                                icon={hasNatInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
                            >
                                {hasNatInfo ? 'Edit Info' : 'Add Info'}
                            </AppButton>
                        );
                    })()
                )}
            </div>
        );
    };

    const renderNationalityEditForm = () => {
        return (
            <Form onSubmit={handleSaveNationality}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Nationality *</Form.Label>
                            <UniversalSearchableDropdown
                                options={nationalityChoices.map(nat => ({ value: nat, label: nat }))}
                                value={nationalityForm.employee_nationality}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_nationality: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Nationality"
                                isClearable={false}
                                disabled={submittingNationality}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">National ID</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter National ID"
                                value={nationalityForm.employee_national_id}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_national_id: e.target.value }))}
                                disabled={submittingNationality}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Passport Number</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Passport Number"
                                value={nationalityForm.employee_passport_number}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_passport_number: e.target.value }))}
                                disabled={submittingNationality}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">SSN</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter SSN"
                                value={nationalityForm.employe_ssn}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employe_ssn: e.target.value }))}
                                disabled={submittingNationality}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <div className="mt-3">
                            <h6 className="fw-semibold text-primary mb-2 fs-13 d-flex align-items-center">
                                <IconifyIcon icon="solar:cloud-upload-broken" className="me-2" />
                                Scanned Documents
                            </h6>
                            <Row className="gy-2">
                                <Col md={4}>
                                    <div className="border rounded p-2 bg-light bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-12 mb-0">
                                                National ID Scanned Copy
                                            </Form.Label>
                                            {getDocumentLink('employee_national_id_scanned_copy')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_national_id_scanned_copy', e.target.files[0] || null)}
                                            disabled={submittingNationality}
                                        />
                                    </div>
                                </Col>

                                <Col md={4}>
                                    <div className="border rounded p-2 bg-light bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-12 mb-0">
                                                Passport Scanned Copy
                                            </Form.Label>
                                            {getDocumentLink('employee_passport_scanned_copy')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_passport_scanned_copy', e.target.files[0] || null)}
                                            disabled={submittingNationality}
                                        />
                                    </div>
                                </Col>

                                <Col md={4}>
                                    <div className="border rounded p-2 bg-light bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-dark fs-12 mb-0">
                                                Other Scanned Document
                                            </Form.Label>
                                            {getDocumentLink('employee_other_nationality_document')}
                                        </div>
                                        <Form.Control
                                            type="file"
                                            size="sm"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={(e) => handleFileChange('employee_other_nationality_document', e.target.files[0] || null)}
                                            disabled={submittingNationality}
                                        />
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </Col>
                </Row>
            </Form>
        );
    };

    const natInfo = employee.nationality_information || {};

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view nationality information.
            </Alert>
        );
    }

    return (
        <div style={{
            borderRadius: '14px',
            border: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
            borderLeft: '4px solid #0284c7',
            background: isDark ? '#1a2236' : '#ffffff',
            overflow: 'hidden',
            boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.2)' : '0 2px 12px rgba(2,132,199,0.06)'
        }}>
            {/* Section header */}
            <div style={{
                padding: '12px 18px',
                background: isDark
                    ? 'linear-gradient(90deg, #17263b 0%, #1a2236 100%)'
                    : 'linear-gradient(90deg, #f0f9ff 0%, #f8faff 100%)',
                borderBottom: isDark ? '1px solid #2a3550' : '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <div style={{
                        width: 30, height: 30, borderRadius: '8px', flexShrink: 0,
                        background: 'linear-gradient(135deg, #0284c7, #06b6d4)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <IconifyIcon icon="solar:global-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#7dd3fc' : '#0369a1', letterSpacing: '-0.1px' }}>
                        Nationality & Identity Details
                    </span>
                </div>
                {renderNationalityHeaderActions()}
            </div>

            {isEditingNationality ? (
                <div className="p-3">
                    {renderNationalityEditForm()}
                </div>
            ) : (
                employee.nationality_information ? (
                    <div style={{ padding: '16px 18px' }}>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                            gap: '16px 20px',
                            marginBottom: '16px'
                        }}>
                            {[
                                { label: 'Nationality', value: natInfo.employee_nationality_display || natInfo.employee_nationality },
                                { label: 'National ID', value: natInfo.employee_national_id, mono: true },
                                { label: 'Passport Number', value: natInfo.employee_passport_number, mono: true },
                                { label: 'SSN', value: natInfo.employe_ssn, mono: true }
                            ].map((f, i) => (
                                <div key={i}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        {f.label}
                                    </div>
                                    <div style={{
                                        fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#e2e8f0' : '#1e293b',
                                        fontFamily: f.mono ? 'monospace' : 'inherit'
                                    }}>
                                        {f.value || '—'}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Available Documents */}
                        <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '12px' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#64748b' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
                                Available Documents
                            </div>
                            <div className="d-flex flex-wrap gap-2">
                                {['employee_national_id_scanned_copy', 'employee_passport_scanned_copy', 'employee_other_nationality_document'].map(docKey => {
                                    const fileUrl = natInfo[`${docKey}_url`] || natInfo[docKey];
                                    if (fileUrl) {
                                        let label = 'Other Document';
                                        let icon = 'solar:document-bold-duotone';
                                        if (docKey === 'employee_national_id_scanned_copy') {
                                            label = 'National ID Copy';
                                            icon = 'solar:card-bold-duotone';
                                        } else if (docKey === 'employee_passport_scanned_copy') {
                                            label = 'Passport Copy';
                                            icon = 'solar:passport-bold-duotone';
                                        }

                                        return (
                                            <a
                                                key={docKey}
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
                                                <IconifyIcon icon={icon} style={{ fontSize: '0.9rem' }} />
                                                {label}
                                            </a>
                                        );
                                    }
                                    return null;
                                })}
                                {!['employee_national_id_scanned_copy', 'employee_passport_scanned_copy', 'employee_other_nationality_document'].some(docKey => natInfo[`${docKey}_url`] || natInfo[docKey]) && (
                                    <span style={{ fontSize: '0.8rem', color: isDark ? '#64748b' : '#94a3b8' }}>No documents uploaded</span>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Nationality information has not been provided for this employee.
                        </Alert>
                    </div>
                )
            )}

            {/* Nationality Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeApi.getNationalityInfoHistory(employee.employee_id)}
                    modelName="Nationality & ID"
                />
            )}

            {/* Global Nationality History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeApi.getNationalityInfoHistory()}
                    modelName="Employee"
                />
            )}
        </div>
    );
};

export default NationalityTab;
