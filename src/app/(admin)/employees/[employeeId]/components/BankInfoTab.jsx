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
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import HistoryButton from '@/components/ui/HistoryButton';

const BankInfoTab = ({ employee, onRefresh, uiPermissions: parentPermissions = {} }) => {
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
        <Card className="shadow-none border mb-0">
            <CardBody className="p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="text-primary fw-bold mb-0 fs-13 d-flex align-items-center">
                        <IconifyIcon icon="solar:card-broken" className="me-2" />
                        Bank Account Details
                    </h6>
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
                <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

                {isEditingBank ? (
                    renderBankEditForm()
                ) : (
                    employee.bank_information ? (
                        <Row className="gy-3">
                            <DetailsField
                                label="Bank Name"
                                value={bankInfo.bank_name || '—'}
                                lg={6}
                            />
                            <DetailsField
                                label="Branch Name"
                                value={bankInfo.branch_name || '—'}
                                lg={6}
                            />
                            <DetailsField
                                label="Account Number"
                                value={bankInfo.account_number || '—'}
                                lg={6}
                            />
                            <DetailsField
                                label="Account Type"
                                value={bankInfo.account_type || '—'}
                                lg={6}
                            />
                            <DetailsField
                                label="Account Holder Name"
                                value={bankInfo.account_holder_name || '—'}
                                lg={6}
                            />
                            <DetailsField
                                label="Bank Address"
                                value={bankInfo.bank_address || '—'}
                                lg={12}
                            />
                        </Row>
                    ) : (
                        <Alert variant="info" className="mb-0">
                            <IconifyIcon icon="solar:info-circle-broken" className="me-2" />
                            Bank information has not been provided for this employee.
                        </Alert>
                    )
                )}
            </CardBody>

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
        </Card>
    );
};

export default BankInfoTab;
