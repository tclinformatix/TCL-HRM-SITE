'use client';

import React, { useState } from 'react';
import { Row, Col, Alert, Form } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { showToast } from '@/utils/toast';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { employeeDetailAPI } from '../utils/employeeDetailApi';
import { DetailsField } from '@/components/details/DetailsCard';

const BankInfoTab = ({ employee, onRefresh, uiPermissions = {} }) => {
    const [isEditingBank, setIsEditingBank] = useState(false);
    const [submittingBank, setSubmittingBank] = useState(false);
    const [bankError, setBankError] = useState('');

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
        setBankError('');
        setIsEditingBank(true);
    };

    const handleCancelEditBank = () => {
        setIsEditingBank(false);
    };

    const handleSaveBank = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setSubmittingBank(true);
        setBankError('');

        try {
            const hasBankInfo = !!employee.bank_information;

            // Conditional validation logic:
            // "if ANY of these 4 is set, all 4 become required: bank_name, branch_name, account_holder_name, account_number"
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
                body.employee_id = employee.id;
                await employeeDetailAPI.createBankInfo(body);
            }

            showToast('Bank information updated successfully', 'success');
            setIsEditingBank(false);
            if (onRefresh) {
                await onRefresh();
            }
        } catch (err) {
            console.error('Error saving bank info:', err);
            setBankError(err.message || 'Failed to save.');
            showToast(err.message || 'Failed to save bank information', 'danger');
        } finally {
            setSubmittingBank(false);
        }
    };

    const renderBankHeaderActions = () => {
        if (!uiPermissions.canUpdate) return null;

        if (isEditingBank) {
            return (
                <div className="d-flex gap-2">
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={handleSaveBank}
                        disabled={submittingBank}
                        loading={submittingBank}
                        icon="solar:diskette-broken"
                    >
                        Save
                    </AppButton>
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={handleCancelEditBank}
                        disabled={submittingBank}
                    >
                        Cancel
                    </AppButton>
                </div>
            );
        }

        return (
            <AppButton
                variant="soft-warning"
                size="sm"
                onClick={handleStartEditBank}
                icon="solar:pen-2-broken"
            >
                Edit
            </AppButton>
        );
    };

    const renderBankEditForm = () => {
        return (
            <Form onSubmit={handleSaveBank}>
                {bankError && (
                    <Alert variant="danger" className="py-2 px-3 fs-13 mb-3">
                        {bankError}
                    </Alert>
                )}
                <Row className="gy-3">
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fw-semibold text-dark fs-13">Bank Name</Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="Enter Bank Name"
                                value={bankForm.bank_name}
                                onChange={(e) => setBankForm(prev => ({ ...prev, bank_name: e.target.value }))}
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
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        );
    };

    const info = employee.bank_information || {};

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0 text-muted fs-14 fw-bold text-uppercase tracking-wider">
                    Bank Information
                </h5>
                {renderBankHeaderActions()}
            </div>
            <hr className="my-2 text-muted" style={{ opacity: 0.15 }} />

            {isEditingBank ? (
                renderBankEditForm()
            ) : (
                employee.bank_information ? (
                    <Row className="gy-3">
                        <DetailsField
                            label="Bank Name"
                            value={info.bank_name}
                            lg={6}
                        />
                        <DetailsField
                            label="Branch Name"
                            value={info.branch_name}
                            lg={6}
                        />
                        <DetailsField
                            label="Account Number"
                            value={info.account_number ? (
                                <code className="bg-light text-dark p-1 rounded select-all font-mono">
                                    {info.account_number}
                                </code>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Account Type"
                            value={info.account_type_display || info.account_type ? (
                                <span className="badge bg-primary text-white fs-12 px-2 py-1 select-none">
                                    {info.account_type_display || info.account_type}
                                </span>
                            ) : ''}
                            lg={6}
                        />
                        <DetailsField
                            label="Account Holder"
                            value={info.account_holder_name}
                            lg={6}
                        />
                        <DetailsField
                            label="Bank Address"
                            value={info.bank_address}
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
        </>
    );
};

export default BankInfoTab;
