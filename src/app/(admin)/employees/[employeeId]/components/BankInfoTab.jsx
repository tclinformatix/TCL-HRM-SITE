'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form, Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';
import { useBulkPagePermissions } from '@/hooks/usePermissions';
import { useLayoutContext } from '@/context/useLayoutContext';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const BankInfoTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const { loading: subPermissionsLoading, hasPermission: hasSubPermission } = useBulkPagePermissions({
        'employee-bank-information': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model']
    });

    const uiPermissions = {
        ...parentPermissions,
        canView: subPermissionsLoading ? true : hasSubPermission('employee-bank-information', 'view'),
        canCreate: subPermissionsLoading ? false : hasSubPermission('employee-bank-information', 'create'),
        canUpdate: subPermissionsLoading ? false : hasSubPermission('employee-bank-information', 'update'),
        canDelete: subPermissionsLoading ? false : hasSubPermission('employee-bank-information', 'delete'),
        canAuditView: subPermissionsLoading ? false : hasSubPermission('employee-bank-information', 'audit-view'),
        canAuditViewModel: subPermissionsLoading ? false : hasSubPermission('employee-bank-information', 'audit-view-model')
    };

    const [isEditingBank, setIsEditingBank] = useState(false);
    const [submittingBank, setSubmittingBank] = useState(false);
    const [showRecordHistoryModal, setShowRecordHistoryModal] = useState(false);
    const [showModelHistoryModal, setShowModelHistoryModal] = useState(false);

    const [bankForm, setBankForm] = useState({
        bank_name: '',
        branch_name: '',
        bank_address: '',
        account_holder_name: '',
        account_number: '',
        account_type: 'Salary'
    });

    if (!employee) return null;

    const accountTypeChoices = [
        'Savings',
        'Salary',
        'Joint',
        'Business',
        'Corporate',
        'NRI',
        'Student',
        'Zero Balance',
        'Recurring Deposit',
        'Current',
        'Fixed Deposit'
    ];

    const handleStartEditBank = () => {
        const info = employee.bank_information || {};
        setBankForm({
            bank_name: info.bank_name || '',
            branch_name: info.branch_name || '',
            bank_address: info.bank_address || '',
            account_holder_name: info.account_holder_name || '',
            account_number: info.account_number || '',
            account_type: info.account_type || 'Salary'
        });
        setIsEditingBank(true);
    };

    const handleCancelEditBank = () => {
        setIsEditingBank(false);
    };

    const handleSaveBank = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingBank(true);

        try {
            const hasBankInfo = !!employee.bank_information;

            const hasAny = bankForm.bank_name?.trim() ||
                            bankForm.branch_name?.trim() ||
                            bankForm.account_holder_name?.trim() ||
                            bankForm.account_number?.trim();

            if (hasAny) {
                if (!bankForm.bank_name?.trim()) {
                    throw new Error('Bank name is required.');
                }
                if (!bankForm.branch_name?.trim()) {
                    throw new Error('Branch name is required.');
                }
                if (!bankForm.account_holder_name?.trim()) {
                    throw new Error('Account holder name is required.');
                }
                if (!bankForm.account_number?.trim()) {
                    throw new Error('Account number is required.');
                }

                // Account number validation: 6-50 digits
                const accNum = bankForm.account_number.trim();
                if (accNum.length < 6 || accNum.length > 50) {
                    throw new Error('Account number must be between 6 and 50 digits long.');
                }
                if (!/^\d+$/.test(accNum)) {
                    throw new Error('Account number must contain digits only.');
                }
            }

            const body = {
                bank_name: bankForm.bank_name?.trim() || '',
                branch_name: bankForm.branch_name?.trim() || '',
                bank_address: bankForm.bank_address?.trim() || '',
                account_holder_name: bankForm.account_holder_name?.trim() || '',
                account_number: bankForm.account_number?.trim() || '',
                account_type: bankForm.account_type
            };

            if (hasBankInfo) {
                await employeeDetailAPI.updateBankInfo(employee.employee_id, body);
            } else {
                body.employee_id = employee.employee_id || employee.id;
                await employeeDetailAPI.createBankInfo(body);
            }

            showToast('Bank information updated successfully', 'success');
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
        const hasBankInfo = !!employee.bank_information;
        const canAction = hasBankInfo ? uiPermissions.canUpdate : uiPermissions.canCreate;
        if (!canAction) return null;

        if (isEditingBank) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="light"
                        size="xs"
                        onClick={handleCancelEditBank}
                        disabled={submittingBank}
                    >
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="xs"
                        onClick={handleSaveBank}
                        disabled={submittingBank}
                        loading={submittingBank}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="outline-primary"
                size="xs"
                onClick={handleStartEditBank}
                icon={hasBankInfo ? "solar:pen-2-broken" : "solar:add-circle-broken"}
            >
                {hasBankInfo ? 'Edit Info' : 'Add Info'}
            </AppButton>
        );
    };

    const renderBankEditForm = () => {
        return (
            <Form onSubmit={handleSaveBank}>
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Bank Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Bank Name"
                                value={bankForm.bank_name}
                                onChange={(e) => setBankForm(prev => ({ ...prev, bank_name: e.target.value }))}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Branch Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Branch Name"
                                value={bankForm.branch_name}
                                onChange={(e) => setBankForm(prev => ({ ...prev, branch_name: e.target.value }))}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Account Number</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Account Number"
                                value={bankForm.account_number}
                                onChange={(e) => setBankForm(prev => ({ ...prev, account_number: e.target.value }))}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Account Type</Form.Label>
                            <UniversalSearchableDropdown
                                options={accountTypeChoices.map(type => ({ value: type, label: type }))}
                                value={bankForm.account_type}
                                onChange={(e) => setBankForm(prev => ({ ...prev, account_type: e.target.value }))}
                                valueKey="value"
                                labelKey="label"
                                placeholder="Select Account Type"
                                isClearable={false}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Account Holder Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Account Holder Name"
                                value={bankForm.account_holder_name}
                                onChange={(e) => setBankForm(prev => ({ ...prev, account_holder_name: e.target.value }))}
                                disabled={submittingBank}
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Bank Address</Form.Label>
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

    if (!subPermissionsLoading && !uiPermissions.canView) {
        return (
            <Alert variant="danger" className="mb-0">
                <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                You do not have permission to view bank information.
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
                        <IconifyIcon icon="solar:card-bold-duotone" style={{ fontSize: '0.9rem', color: '#fff' }} />
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.82rem', color: isDark ? '#7dd3fc' : '#0369a1', letterSpacing: '-0.1px' }}>
                        Bank Account Details
                    </span>
                </div>
                <div className="d-flex gap-2 align-items-center">
                    {!isEditingBank && uiPermissions.canAuditView && (
                        <HistoryButton
                            variant="outline-secondary"
                            size="xs"
                            onClick={() => setShowRecordHistoryModal(true)}
                            label="Bank Information History"
                            type="button"
                        />
                    )}
                    {!isEditingBank && uiPermissions.canAuditViewModel && (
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
                            { label: 'Bank Address', value: bankInfo.bank_address }
                        ].map((f, i) => (
                            <div key={i} style={f.label === 'Bank Address' ? { gridColumn: 'span 2' } : {}}>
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
