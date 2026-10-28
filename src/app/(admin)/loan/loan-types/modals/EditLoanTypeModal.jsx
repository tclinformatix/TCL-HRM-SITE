'use client';

import React, { useState, useEffect } from 'react';
import AppModal from '@/components/ui/AppModal';
import { showToast } from '@/utils/toast';
import LoanTypeFormFields, { EMPTY_LOAN_TYPE_FORM, validateLoanTypeForm } from '../components/LoanTypeFormFields';

const toInput = (val) => (val !== undefined && val !== null ? String(val) : '');

const EditLoanTypeModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState(EMPTY_LOAN_TYPE_FORM);

    useEffect(() => {
        if (show && record) {
            setFormData({
                loan_name: record.loan_name || '',
                max_loan_calculation_type: record.max_loan_calculation_type || 'FIXED',
                max_loan_amount: toInput(record.max_loan_amount),
                max_loan_percentage: toInput(record.max_loan_percentage),
                interest_rate: toInput(record.interest_rate) || '0',
                interest_method: record.interest_method || 'FLAT',
                max_repayment_period_months: toInput(record.max_repayment_period_months),
                repayment_type: record.repayment_type || 'MONTHLY',
                allow_multiple: Boolean(record.allow_multiple),
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
                description: record.description || '',
            });
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const error = validateLoanTypeForm(formData);
        if (error) {
            showToast(error, 'danger');
            return;
        }
        onSubmit(formData);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Loan Type"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:check-circle-broken"
            submitting={submitting}
            submitDisabled={!formData.loan_name.trim() || submitting}
        >
            <LoanTypeFormFields formData={formData} onChange={handleChange} idPrefix="edit-loan-type" />
        </AppModal>
    );
};

export default EditLoanTypeModal;
