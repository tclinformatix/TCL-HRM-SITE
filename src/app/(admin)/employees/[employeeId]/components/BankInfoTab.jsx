'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import {
  DetailsField,
  DocumentDownloadButton,
  IconifyIcon,
  AppButton,
  showToast,
  UniversalSearchableDropdown,
  HistoryViewModal,
  RecordHistoryModal,
  useFeaturePermissions,
} from '@/core';
import { SENT_FOR_APPROVAL } from '@/app/(admin)/employee-onboarding/onboarding-requests/utils/onboardingRequestApi';
import CardEditActions from '@/components/ui/CardEditActions';
import { useLayoutContext } from '@/context/useLayoutContext';
import HistoryButton from '@/components/ui/HistoryButton';

const BankInfoTab = ({ employee, onRefresh }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: permissionsLoading, can } = useFeaturePermissions('employee');

    const [isEditingBank, setIsEditingBank] = useState(false);
    const [submittingBank, setSubmittingBank] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [bankUtils, setBankUtils] = useState(null);
    const [loadingUtils, setLoadingUtils] = useState(false);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            setLoadingUtils(true);
            try {
                const data = await employeeDetailAPI.getBankInfoUtils();
                if (isMounted) {
                    setBankUtils(data || {});
                }
            } catch (err) {
                console.error('[BankInfoTab] Failed to fetch bank utils:', err);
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

    const accountTypeOptions = useMemo(() => {
        const choices = bankUtils?.account_type_choice || bankUtils?.account_type_choices;
        if (!choices) return [];
        if (Array.isArray(choices)) {
            return choices.map(opt => typeof opt === 'object' ? opt : { value: opt, label: opt });
        }
        return Object.entries(choices).map(([key, val]) => ({
            value: key,
            label: typeof val === 'string' ? val : (val?.label || key)
        }));
    }, [bankUtils]);

    const [bankForm, setBankForm] = useState({
        bank_name: '',
        branch_name: '',
        bank_address: '',
        account_holder_name: '',
        account_number: '',
        account_type: ''
    });
    const [formErrors, setFormErrors] = useState({});

    if (!employee) return null;

    const handleStartEditBank = () => {
        const info = employee.bank_information || {};
        const employeeFullName = [employee.employee_first_name, employee.employee_last_name].filter(Boolean).join(' ');
        setBankForm({
            bank_name: info.bank_name || '',
            branch_name: info.branch_name || '',
            bank_address: info.bank_address || '',
            account_holder_name: info.account_holder_name || employeeFullName || '',
            account_number: info.account_number || '',
            account_type: info.account_type || accountTypeOptions[0]?.value || ''
        });
        setFormErrors({});
        setIsEditingBank(true);
    };

    const handleCancelEditBank = () => {
        setFormErrors({});
        setIsEditingBank(false);
    };

    const validateBankForm = () => {
        const errors = {};
        const hasAny = bankForm.bank_name?.trim() ||
                        bankForm.branch_name?.trim() ||
                        bankForm.account_holder_name?.trim() ||
                        bankForm.account_number?.trim() ||
                        bankForm.bank_address?.trim();

        if (hasAny) {
            if (!bankForm.bank_name?.trim()) {
                errors.bank_name = 'Bank name is required.';
            }
            if (!bankForm.branch_name?.trim()) {
                errors.branch_name = 'Branch name is required.';
            }
            if (!bankForm.account_holder_name?.trim()) {
                errors.account_holder_name = 'Account holder name is required.';
            }
            if (!bankForm.account_number?.trim()) {
                errors.account_number = 'Account number is required.';
            } else {
                const accNum = bankForm.account_number.trim();
                if (accNum.length < 6 || accNum.length > 50) {
                    errors.account_number = 'Account number must be between 6 and 50 characters long.';
                } else if (!/^\d+(-\d+)?$/.test(accNum)) {
                    errors.account_number = 'Account number must contain digits only, with at most one hyphen.';
                }
            }
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSaveBank = async (e) => {
        if (e && e.preventDefault) e.preventDefault();

        if (!validateBankForm()) {
            showToast('Please correct the errors in the form.', 'danger');
            return;
        }

        setSubmittingBank(true);

        try {
            const hasBankInfo = !!employee.bank_information;

            let accHolder = bankForm.account_holder_name?.trim();
            if (!accHolder) {
                const employeeFullName = [employee.employee_first_name, employee.employee_last_name].filter(Boolean).join(' ');
                if (employeeFullName) accHolder = employeeFullName;
            }

            const body = {
                bank_name: bankForm.bank_name?.trim() || '',
                branch_name: bankForm.branch_name?.trim() || '',
                bank_address: bankForm.bank_address?.trim() || '',
                account_holder_name: accHolder || '',
                account_number: bankForm.account_number?.trim() || '',
                account_type: bankForm.account_type
            };

            if (hasBankInfo) {
                await employeeDetailAPI.updateBankInfo(employee.employee_id, body);
            } else {
                body.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createBankInfo(body);
            }

            showToast(SENT_FOR_APPROVAL, 'success');
            setFormErrors({});
            setIsEditingBank(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving bank info:', err);
            showToast(err.message || 'Failed to save bank information', 'danger');
        } finally {
            setSubmittingBank(false);
        }
    };

    const renderBankHeaderActions = () => {
        return (
            <CardEditActions
                isEditing={isEditingBank}
                onEdit={handleStartEditBank}
                onCancel={handleCancelEditBank}
                onSave={handleSaveBank}
                submitting={submittingBank}
                canUpdate={can.update}
                canCreate={can.create}
                hasData={!!employee.bank_information}
                editLabel="Edit Info"
                addLabel="Add Info"
            />
        );
    };

    const renderBankEditForm = () => {
        return (
            <Form onSubmit={handleSaveBank}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">
                                Bank Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Bank Name"
                                value={bankForm.bank_name}
                                onChange={(e) => {
                                    setBankForm(prev => ({ ...prev, bank_name: e.target.value }));
                                    if (formErrors.bank_name) setFormErrors(prev => ({ ...prev, bank_name: '' }));
                                }}
                                isInvalid={!!formErrors.bank_name}
                                disabled={submittingBank}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.bank_name}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">
                                Branch Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Branch Name"
                                value={bankForm.branch_name}
                                onChange={(e) => {
                                    setBankForm(prev => ({ ...prev, branch_name: e.target.value }));
                                    if (formErrors.branch_name) setFormErrors(prev => ({ ...prev, branch_name: '' }));
                                }}
                                isInvalid={!!formErrors.branch_name}
                                disabled={submittingBank}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.branch_name}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">
                                Account Number <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Account Number"
                                value={bankForm.account_number}
                                onChange={(e) => {
                                    setBankForm(prev => ({ ...prev, account_number: e.target.value }));
                                    if (formErrors.account_number) setFormErrors(prev => ({ ...prev, account_number: '' }));
                                }}
                                isInvalid={!!formErrors.account_number}
                                disabled={submittingBank}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.account_number}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Account Type</Form.Label>
                            <UniversalSearchableDropdown
                                options={accountTypeOptions}
                                value={bankForm.account_type}
                                onChange={(e) => {
                                    const val = e?.target ? e.target.value : e;
                                    setBankForm(prev => ({ ...prev, account_type: val }));
                                    if (formErrors.account_type) setFormErrors(prev => ({ ...prev, account_type: '' }));
                                }}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Account Type"
                                isClearable={false}
                                disabled={submittingBank || loadingUtils}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">
                                Account Holder Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Account Holder Name"
                                value={bankForm.account_holder_name}
                                onChange={(e) => {
                                    setBankForm(prev => ({ ...prev, account_holder_name: e.target.value }));
                                    if (formErrors.account_holder_name) setFormErrors(prev => ({ ...prev, account_holder_name: '' }));
                                }}
                                isInvalid={!!formErrors.account_holder_name}
                                disabled={submittingBank}
                            />
                            <Form.Control.Feedback type="invalid">
                                {formErrors.account_holder_name}
                            </Form.Control.Feedback>
                            <Form.Text className="text-muted fs-11 mt-1 d-block">
                                Leave blank to auto-fill with employee name
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-body fs-13">Bank Address</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Enter Bank Address"
                                value={bankForm.bank_address}
                                onChange={(e) => setBankForm(prev => ({ ...prev, bank_address: e.target.value }))}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    const bankInfo = employee.bank_information || {};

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
                display: 'flex',
alignItems: 'center',
justifyContent: 'space-between',
flexWrap: 'wrap',
gap: 10
            }}>
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:card-broken" className="fs-17 text-secondary" />
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: isDark ? '#f1f5f9' : '#111827' }}>
                        Bank Account Details
                    </span>
                </div>
                <div className="d-flex flex-wrap gap-2 align-items-center">
                    {!isEditingBank && can.auditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Bank History"
                            type="button"
                        />
                    )}
                    {!isEditingBank && can.auditViewModel && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowModelHistoryModal(true)}
                            label="Audit History"
                            type="button"
                        />
                    )}
                    {renderBankHeaderActions()}
                </div>
            </div>

            {isEditingBank ? (
                <div className="p-3">
                    {renderBankEditForm()}
                </div>
            ) : (
                employee.bank_information ? (
                    <div style={{
                        padding: '16px 18px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                        gap: '16px 20px'
                    }}>
                        {[
                            { label: 'Bank Name', value: bankInfo.bank_name },
                            { label: 'Branch Name', value: bankInfo.branch_name },
                            { label: 'Account Number', value: bankInfo.account_number, mono: true },
                            { label: 'Account Type', value: bankInfo.account_type },
                            { label: 'Account Holder Name', value: bankInfo.account_holder_name },
                            { label: 'Bank Address', value: bankInfo.bank_address },
                            {
                                label: 'Bank Document',
                                custom: bankInfo.bank_document_url ? (
                                    <DocumentDownloadButton fileUrl={bankInfo.bank_document_url} label="Download" />
                                ) : null
                            }
                        ].map((f, i) => (
                            <div key={i} style={f.label === 'Bank Address' ? { gridColumn: 'span 2' } : {}}>
                                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: isDark ? '#94a3b8' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>
                                    {f.label}
                                </div>
                                <div style={{
                                    fontSize: '0.85rem',
fontWeight: 700,
color: isDark ? '#f8fafc' : '#1e293b',
                                    fontFamily: f.mono ? 'monospace' : 'inherit'
                                }}>
                                    {f.custom || f.value || <span style={{ color: isDark ? '#64748b' : '#94a3b8' }}>—</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ padding: '20px 18px' }}>
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Bank information has not been provided for this employee.
                        </Alert>
                    </div>
                )
            )}

            {/* Employee Bank Record History Modal */}
            {showRecordHistoryModal && (
                <RecordHistoryModal
                    show={showRecordHistoryModal}
                    onHide={() => setShowRecordHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getBankInfoHistory(employee.employee_id)}
                    modelName="Bank Information"
                />
            )}

            {/* Global Bank Model History Modal */}
            {showModelHistoryModal && (
                <HistoryViewModal
                    show={showModelHistoryModal}
                    onHide={() => setShowModelHistoryModal(false)}
                    fetchData={() => employeeDetailAPI.getBankInfoModelHistory()}
                    modelName="Bank Information"
                />
            )}
        </div>
    );
};

export default BankInfoTab;
