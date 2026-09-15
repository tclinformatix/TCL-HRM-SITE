'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { myEarlyPayoutApi } from '../utils/myEarlyPayoutApi';

const CreateMyEarlyPayoutModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    // { payrollRunId, reason, remarks } — set when arriving from My Advances.
    prefill = null,
}) => {
    const [companyId, setCompanyId] = useState(preselectedCompany || '');
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [payrollRunId, setPayrollRunId] = useState('');
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');
    const [loadingRuns, setLoadingRuns] = useState(false);

    // Reset (or pre-fill) when modal opens
    useEffect(() => {
        if (show) {
            setCompanyId(preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''));
            setPayrollRunId(prefill?.payrollRunId ? String(prefill.payrollRunId) : '');
            setReason(prefill?.reason || '');
            setRemarks(prefill?.remarks || '');
        }
    }, [show, preselectedCompany, companies, prefill]);

    // Fetch employee's approved payroll runs when company changes. The selected
    // run is not cleared here — the company picker already does that, and doing
    // it here would wipe a pre-filled run in the same commit it is set.
    useEffect(() => {
        if (!show || !companyId) {
            setPayrollRuns([]);
            return;
        }

        let isMounted = true;
        setLoadingRuns(true);
        myEarlyPayoutApi
            .getUtils({ company_id: companyId, payroll_run: 'true' })
            .then((res) => {
                if (!isMounted) return;
                const list = res?.payroll_run?.results || [];
                const options = list.map((item) => ({
                    value: String(item.id),
                    label: `${item.run_name} (${item.pay_period__period_name || 'Period'})`,
                }));
                setPayrollRuns(options);
            })
            .catch(() => {
                if (isMounted) setPayrollRuns([]);
            })
            .finally(() => {
                if (isMounted) setLoadingRuns(false);
            });

        return () => {
            isMounted = false;
        };
    }, [show, companyId]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!payrollRunId || !reason.trim()) return;

        onSubmit({
            payroll_run: payrollRunId,
            reason: reason.trim(),
            remarks: remarks.trim(),
        });
    };

    const isFormValid = Boolean(payrollRunId && reason.trim());

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Request Early Payout"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Submit Request"
            submitting={submitting}
            submitDisabled={!isFormValid}
        >
            <Row className="g-3">
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={companyId}
                        onChange={(e) => {
                            setCompanyId(e.target.value);
                            setPayrollRunId('');
                        }}
                        valueKey="id"
                        labelKey="name"
                        disabled={companies.length <= 1}
                    />
                </Col>

                <Col md={12}>
                    <UniversalSearchableDropdown
                        label={
                            <span>
                                Approved Payroll Run <span className="text-danger">*</span>
                            </span>
                        }
                        options={payrollRuns}
                        value={payrollRunId}
                        onChange={(e) => setPayrollRunId(e.target.value)}
                        placeholder={
                            !companyId
                                ? 'Select a company first'
                                : loadingRuns
                                ? 'Loading eligible payroll runs...'
                                : 'Select Approved Payroll Run'
                        }
                        disabled={!companyId || loadingRuns}
                        showIcon={false}
                    />
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Reason for Early Payout <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Enter reason for early payout..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>Remarks (Optional)</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Any additional notes or remarks..."
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateMyEarlyPayoutModal;
