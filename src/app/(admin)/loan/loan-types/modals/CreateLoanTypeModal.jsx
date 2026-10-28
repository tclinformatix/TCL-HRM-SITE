'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { showToast } from '@/utils/toast';
import LoanTypeFormFields, { EMPTY_LOAN_TYPE_FORM, validateLoanTypeForm } from '../components/LoanTypeFormFields';

const CreateLoanTypeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({ company: '', ...EMPTY_LOAN_TYPE_FORM });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                ...EMPTY_LOAN_TYPE_FORM,
            });
        }
    }, [show, preselectedCompany, companies]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.company) {
            showToast('Please select a company.', 'danger');
            return;
        }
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
            title="Create Loan Type"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Loan Type"
            submitIcon="solar:add-circle-broken"
            submitting={submitting}
            submitDisabled={!formData.company || !formData.loan_name.trim() || submitting}
        >
            <Row className="g-3 mb-3">
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={formData.company}
                        onChange={(e) => handleChange('company', e.target.value)}
                        disabled={Boolean(preselectedCompany) && companies.length <= 1}
                        required
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>
            </Row>
            <LoanTypeFormFields formData={formData} onChange={handleChange} idPrefix="create-loan-type" />
        </AppModal>
    );
};

export default CreateLoanTypeModal;
