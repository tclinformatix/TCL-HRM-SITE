'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { earlyPayoutApi } from '../utils/earlyPayoutApi';

const CreateEarlyPayoutModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    // { payrollRunId, employeeId, reason, remarks } — set when arriving from
    // Salary Advance Management.
    prefill = null,
}) => {
    const [companyId, setCompanyId] = useState(preselectedCompany || '');
    const [payrollRuns, setPayrollRuns] = useState([]);
    const [payrollRunId, setPayrollRunId] = useState('');
    const [employees, setEmployees] = useState([]);
    const [employeeId, setEmployeeId] = useState('');
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');
    const [loadingRuns, setLoadingRuns] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(false);

    // Reset (or pre-fill) when modal opens
    useEffect(() => {
        if (show) {
            setCompanyId(preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''));
            setPayrollRunId(prefill?.payrollRunId ? String(prefill.payrollRunId) : '');
            setEmployeeId(prefill?.employeeId ? String(prefill.employeeId) : '');
            setReason(prefill?.reason || '');
            setRemarks(prefill?.remarks || '');
        }
    }, [show, preselectedCompany, companies, prefill]);

    // Fetch payroll runs when company changes. Selections are not cleared in
    // these fetch effects — the pickers' own onChange already does that, and
    // clearing here would wipe pre-filled values in the same commit they are set.
    useEffect(() => {
        if (!show || !companyId) {
            setPayrollRuns([]);
            return;
        }

        let isMounted = true;
        setLoadingRuns(true);
        earlyPayoutApi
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

    // Fetch employees when payroll run changes
    useEffect(() => {
        if (!show || !companyId || !payrollRunId) {
            setEmployees([]);
            return;
        }

        // The list is paged, so a pre-filled employee may not be on the first
        // page — fetch them by id and put them on top so the picker can show them.
        const wantedEmployeeId =
            prefill?.employeeId && String(prefill.payrollRunId) === String(payrollRunId)
                ? String(prefill.employeeId)
                : null;
        const baseParams = { company_id: companyId, payroll_run_id: payrollRunId, employee: 'true' };

        let isMounted = true;
        setLoadingEmployees(true);
        earlyPayoutApi
            .getUtils(baseParams)
            .then(async (res) => {
                let list = res?.employee?.results || [];
                const isListed = (item) => String(item.employee__employee_id) === wantedEmployeeId;
                if (wantedEmployeeId && !list.some(isListed)) {
                    const match = await earlyPayoutApi.getUtils({ ...baseParams, employee_search: wantedEmployeeId });
                    list = [...(match?.employee?.results || []).filter(isListed), ...list];
                }
                return list;
            })
            .then((list) => {
                if (!isMounted) return;
                const options = list.map((item) => {
                    const parts = [
                        item.employee__employee_first_name,
                        item.employee__employee_middle_name,
                        item.employee__employee_last_name,
                    ]
                        .filter(Boolean)
                        .map((s) => s.trim());
                    const name = parts.join(' ');
                    return {
                        value: String(item.employee__employee_id),
                        label: `${item.employee__employee_id} - ${name}`,
                    };
                });
                setEmployees(options);
            })
            .catch(() => {
                if (isMounted) setEmployees([]);
            })
            .finally(() => {
                if (isMounted) setLoadingEmployees(false);
            });

        return () => {
            isMounted = false;
        };
    }, [show, companyId, payrollRunId, prefill]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!companyId || !employeeId || !payrollRunId || !reason.trim()) return;

        onSubmit({
            company_id: companyId,
            employee: employeeId,
            payroll_run: payrollRunId,
            reason: reason.trim(),
            remarks: remarks.trim(),
        });
    };

    const isFormValid = Boolean(companyId && payrollRunId && employeeId && reason.trim());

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
                            setEmployeeId('');
                        }}
                        valueKey="id"
                        labelKey="name"
                        disabled={companies.length <= 1}
                    />
                </Col>

                <Col md={6}>
                    <UniversalSearchableDropdown
                        label={
                            <span>
                                Approved Payroll Run <span className="text-danger">*</span>
                            </span>
                        }
                        options={payrollRuns}
                        value={payrollRunId}
                        onChange={(e) => {
                            setPayrollRunId(e.target.value);
                            setEmployeeId('');
                        }}
                        placeholder={loadingRuns ? 'Loading payroll runs...' : 'Select Approved Payroll Run'}
                        disabled={!companyId || loadingRuns}
                        showIcon={false}
                    />
                </Col>

                <Col md={6}>
                    <UniversalSearchableDropdown
                        label={
                            <span>
                                Eligible Employee <span className="text-danger">*</span>
                            </span>
                        }
                        options={employees}
                        value={employeeId}
                        onChange={(e) => setEmployeeId(e.target.value)}
                        placeholder={
                            !payrollRunId
                                ? 'Select a payroll run first'
                                : loadingEmployees
                                ? 'Loading employees...'
                                : 'Select Employee'
                        }
                        disabled={!payrollRunId || loadingEmployees}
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

export default CreateEarlyPayoutModal;
