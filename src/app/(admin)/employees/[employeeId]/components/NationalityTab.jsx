'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
import CardEditActions from '@/components/ui/CardEditActions';
import { useFeaturePermissions } from '@/core';
import { useLayoutContext } from '@/context/useLayoutContext';

const NationalityTab = ({ employee, onRefresh }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: permissionsLoading, can } = useFeaturePermissions('employee');

    const [isEditingNationality, setIsEditingNationality] = useState(false);
    const [submittingNationality, setSubmittingNationality] = useState(false);

    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [natUtils, setNatUtils] = useState(null);
    const [loadingUtils, setLoadingUtils] = useState(false);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            setLoadingUtils(true);
            try {
                const data = await employeeDetailAPI.getNationalityDetailsUtils();
                if (isMounted) {
                    setNatUtils(data || {});
                }
            } catch (err) {
                console.error('[NationalityTab] Failed to fetch nationality utils:', err);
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

    const nationalityOptions = useMemo(() => {
        const choices = natUtils?.nationality_choice;
        if (!choices) return [];
        if (Array.isArray(choices)) {
            return choices.map(opt => typeof opt === 'object' ? opt : { value: opt, label: opt });
        }
        return Object.entries(choices).map(([key, val]) => ({
            value: key,
            label: typeof val === 'string' ? val : (val?.label || key)
        }));
    }, [natUtils]);

    const [nationalityForm, setNationalityForm] = useState({
        employee_nationality: '',
        employee_national_id: '',
        employee_passport_number: '',
        employe_ssn: '',
        employee_birth_certificate_number: ''
    });

    const [documentFiles, setDocumentFiles] = useState({
        employee_national_id_scanned_copy: null,
        employee_passport_scanned_copy: null,
        employee_other_nationality_document: null
    });

    if (!employee) return null;

    const handleStartEditNationality = () => {
        const info = employee.nationality_information || {};
        setNationalityForm({
            employee_nationality: info.employee_nationality || nationalityOptions[0]?.value || '',
            employee_national_id: info.employee_national_id || '',
            employee_passport_number: info.employee_passport_number || '',
            employe_ssn: info.employe_ssn || '',
            employee_birth_certificate_number: info.employee_birth_certificate_number || ''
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
                             nationalityForm.employe_ssn?.trim() ||
                             nationalityForm.employee_birth_certificate_number?.trim();

            if (!hasIdent) {
                throw new Error('At least one identifier (National ID, Passport, SSN, or Birth Certificate Number) is required.');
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
            formData.append('employee_birth_certificate_number', nationalityForm.employee_birth_certificate_number?.trim() || '');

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
            <CardEditActions
                isEditing={isEditingNationality}
                onEdit={handleStartEditNationality}
                onCancel={handleCancelEditNationality}
                onSave={handleSaveNationality}
                submitting={submittingNationality}
                canUpdate={can.update}
                canCreate={can.create}
                hasData={!!employee.nationality_information}
                editLabel="Edit Info"
                addLabel="Add Info"
                extraActions={
                    <>
                        {can.auditView && (
                            <HistoryButton
                                variant="outline-secondary"
                                size="xs"
                                onClick={() => setShowRecordHistoryModal(true)}
                                label="Nationality Information History"
                                type="button"
                            />
                        )}
                        {can.auditViewModel && (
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

    const renderNationalityEditForm = () => {
        return (
            <Form onSubmit={handleSaveNationality}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Nationality *</Form.Label>
                            <UniversalSearchableDropdown
                                options={nationalityOptions}
                                value={nationalityForm.employee_nationality}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_nationality: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Nationality"
                                isClearable={false}
                                disabled={submittingNationality || loadingUtils}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">National ID</Form.Label>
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
                            <Form.Label className="fw-semibold text-body fs-13">Passport Number</Form.Label>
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
                            <Form.Label className="fw-semibold text-body fs-13">SSN</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter SSN"
                                value={nationalityForm.employe_ssn}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employe_ssn: e.target.value }))}
                                disabled={submittingNationality}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Birth Certificate Number</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Birth Certificate Number"
                                maxLength={30}
                                value={nationalityForm.employee_birth_certificate_number}
                                onChange={(e) => setNationalityForm(prev => ({ ...prev, employee_birth_certificate_number: e.target.value }))}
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
                                    <div className="border rounded p-2 bg-body-tertiary bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-body fs-12 mb-0">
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
                                    <div className="border rounded p-2 bg-body-tertiary bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-body fs-12 mb-0">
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
                                    <div className="border rounded p-2 bg-body-tertiary bg-opacity-50">
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <Form.Label className="fw-semibold text-body fs-12 mb-0">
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

    if (!permissionsLoading && !can.view) {
        return null;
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
                    <IconifyIcon icon="solar:global-broken" className="fs-17 text-secondary" />
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: isDark ? '#f1f5f9' : '#111827' }}>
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
                                { label: 'SSN', value: natInfo.employe_ssn, mono: true },
                                { label: 'Birth Certificate Number', value: natInfo.employee_birth_certificate_number, mono: true }
                            ].map((f, i) => (
                                <div key={i}>
                                    <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                        {f.label}
                                    </div>
                                    <div style={{
                                        fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#f8fafc' : '#1e293b',
                                        fontFamily: f.mono ? 'monospace' : 'inherit'
                                    }}>
                                        {f.value || <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Available Documents */}
                        <div style={{ borderTop: isDark ? '1px solid #2a3550' : '1px solid #f1f5f9', paddingTop: '12px' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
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
                                    <span style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b' }}>No documents uploaded</span>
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
