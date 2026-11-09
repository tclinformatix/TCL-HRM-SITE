
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import LoanAdjustmentsEditor, {
    adjustmentsFromSaved, useLoanAdjustments,
} from '@/components/payroll/advance/LoanAdjustmentsEditor';
import OutstandingSkipsEditor, { skipsPayload } from '@/components/payroll/advance/OutstandingSkipsEditor';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditSalaryAdvanceModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
    record = null
}) => {
    const [formData, setFormData] = useState({
        employee: '',
        employee_name: '',
        advance_amount: '',
        advance_date: '',
        recovery_start_period: '',
        recovery_installments: 1,
        reason: '',
        remarks: ''
    });

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            employee: { value: formData.employee, queryParamKey: 'employee_id' },
            pay_period: {
                dependsOn: 'company',
                // Sent so each period says whether this employee's payroll for
                // it is already approved.
                optionalDependsOn: 'employee',
                value: formData.recovery_start_period,
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            }
        },
        { syncUrl: false }
    );

    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Same rule as the create form: a period whose payroll is already approved
    // for this employee locks the form and points to an early payout instead.
    const selectedPeriod = (payPeriodField?.options || []).find(
        (o) => String(o.value) === String(formData.recovery_start_period)
    );
    const approvedPayrollRunId = formData.employee ? selectedPeriod?.approved_payroll_run_id : null;

    // Seeded from what is saved on the advance each time the modal opens.
    const loanAdjust = useLoanAdjustments({});
    const { setAdjustments } = loanAdjust;
    const [outstandingSkips, setOutstandingSkips] = useState([]);

    // This advance's own amount is excluded, so editing it does not count against itself.
    // Its loan adjustments are sent as edited, replacing the saved ones in the projection.
    const headroomState = useAdvanceHeadroom({
        fetcher: ({ employee, period, exclude, loans, skips }) => salaryAdvanceApi.getAdvanceHeadroom({
            employeeId: employee,
recoveryStartPeriod: period,
excludeAdvance: exclude,
            loanAdjustments: loans,
outstandingSkips: skips,
        }),
        params: {
            employee: formData.employee,
            period: formData.recovery_start_period,
            exclude: record?.id,
            loans: loanAdjust.debouncedPayload,
            skips: outstandingSkips,
        },
        enabled: show && Boolean(formData.employee && formData.recovery_start_period),
    });
    const headroom = headroomState.data?.headroom;
    const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
    const overCap = maxRequestable !== null && Number(formData.advance_amount || 0) > maxRequestable;
    const periodBlocked = Boolean(headroomState.data) && !headroom;
    const adjustmentsPending = JSON.stringify(loanAdjust.payload) !== JSON.stringify(loanAdjust.debouncedPayload);

    // The loans stay listed while a re-projection loads.
    const [loans, setLoans] = useState([]);
    const [outstandings, setOutstandings] = useState([]);
    useEffect(() => {
        if (headroom?.loans) setLoans(headroom.loans);
        if (headroom?.outstandings) setOutstandings(headroom.outstandings);
    }, [headroom]);
    const legacyInstallments = Number(record?.recovery_installments || 1) > 1;

    const buildEarlyPayoutHref = () => {
        const params = new URLSearchParams();
        if (preselectedCompany) params.set('company', preselectedCompany);
        params.set('early_payout_run', approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '');
        params.set('early_payout_employee', formData.employee);
        if (formData.reason?.trim()) params.set('early_payout_reason', formData.reason.trim());
        if (formData.remarks?.trim()) params.set('early_payout_remarks', formData.remarks.trim());
        return `/salary/employee-early-payouts?${params.toString()}`;
    };

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (show) {
            handleClearFilters();
        }
    }, [show, handleClearFilters]);

    useEffect(() => {
        if (show && record) {
            setFormData({
                employee: record.employee || '',
                employee_name: record.employee_full_name || record.employee_name || '',
                advance_amount: record.advance_amount || '',
                advance_date: record.advance_date || '',
                recovery_start_period: record.recovery_start_period || '',
                recovery_installments: record.recovery_installments || 1,
                reason: record.reason || '',
                remarks: record.remarks || ''
            });
            setAdjustments(adjustmentsFromSaved(record.loan_adjustments || []));
            setLoans([]);
            setOutstandingSkips(skipsPayload(record.outstanding_skips || []));
            setOutstandings([]);
        }
    }, [show, record, setAdjustments]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (approvedPayrollRunId || periodBlocked || overCap) return;
        // Repaid in full from one period's salary; the server accepts nothing else.
        onSubmit({
            ...formData,
recovery_installments: 1,
loan_adjustments: loanAdjust.payload,
            outstanding_skips: outstandingSkips,
        });
    };

    const isSubmitDisabled = submitting || Boolean(approvedPayrollRunId) || periodBlocked || overCap
        || headroomState.loading || adjustmentsPending || !formData.advance_amount || !formData.recovery_start_period;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Advance"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Updating..." : "Update Salary Advance"}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form onSubmit={handleSubmit}>
                <AdvanceFormLayout
                    aside={(
                        <AdvanceLimitAside
                            ready={Boolean(formData.recovery_start_period)}
                            prompt="Choose the pay period the advance is repaid from to see how much this employee can take."
                            headroomState={headroomState}
                            amount={formData.advance_amount}
                            periodName={selectedPeriod?.period_name}
                            approvedPayrollRunId={approvedPayrollRunId}
                            earlyPayoutHref={buildEarlyPayoutHref()}
                            subject="This employee is"
                        />
                    )}>
                <Row className="g-3">
                    {companies.length > 0 && (
                        <Col md={12}>
                            <CompanyFilter
                                options={companies}
                                value={preselectedCompany}
                                onChange={() => {}}
                                valueKey="id"
                                labelKey="name"
                                disabled
                            />
                        </Col>
                    )}

                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee</Form.Label>
                            <Form.Control
                                type="text"
                                value={formData.employee_name ? `${formData.employee_name} (${formData.employee})` : formData.employee}
                                disabled
                            />
                        </Form.Group>
                    </Col>

                    {legacyInstallments && (
                        <Col md={12}>
                            <div className="rounded-3 border p-2 px-3 fs-13 d-flex align-items-start gap-2 bg-info-subtle border-info-subtle">
                                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                                <span>
                                    This draft was raised over {record.recovery_installments} instalments. Advances are now
                                    repaid in full from one pay period&apos;s salary — saving switches it to that.
                                </span>
                            </div>
                        </Col>
                    )}

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Repaid From (Pay Period) <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                options={payPeriodField?.options || []}
                                value={formData.recovery_start_period}
                                onChange={(e) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        recovery_start_period: e.target.value
                                    }));
                                    // Installments are per period: a new period starts over.
                                    if (String(e.target.value) !== String(formData.recovery_start_period)) {
                                        setAdjustments({});
                                        setLoans([]);
                                        setOutstandingSkips([]);
                                        setOutstandings([]);
                                    }
                                    handleFilterChange('pay_period_id', e.target.value);
                                }}
                                placeholder={payPeriodField?.loading ? "Loading Pay Periods..." : "Select Pay Period"}
                                name="recovery_start_period"
                                showIcon={false}
                                disabled={payPeriodField?.loading}
                                isInvalid={!!formErrors.recovery_start_period}
                            />
                            {formErrors.recovery_start_period && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.recovery_start_period[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="advance_date"
                                value={formData.advance_date}
                                onChange={handleFormChange}
                                max={today}
                                required
                            />
                            <Form.Text className="text-muted">
                                Advance date cannot be in the future
                            </Form.Text>
                            {formErrors.advance_date && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.advance_date[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    {loans.length > 0 && !approvedPayrollRunId && (
                        <Col md={12}>
                            <LoanAdjustmentsEditor
                                loans={loans}
                                adjustments={loanAdjust.adjustments}
                                onChange={setAdjustments}
                                periodName={selectedPeriod?.period_name}
                                disabled={submitting}
                            />
                            {formErrors.loan_adjustments && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {[].concat(formErrors.loan_adjustments).join(' ')}
                                </div>
                            )}
                        </Col>
                    )}

                    {outstandings.length > 0 && !approvedPayrollRunId && (
                        <Col md={12}>
                            <OutstandingSkipsEditor
                                items={outstandings}
                                skips={outstandingSkips}
                                onChange={setOutstandingSkips}
                                periodName={selectedPeriod?.period_name}
                                disabled={submitting}
                            />
                            {formErrors.outstanding_skips && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {[].concat(formErrors.outstanding_skips).join(' ')}
                                </div>
                            )}
                        </Col>
                    )}

                    <Col md={12}>
                        <AdvanceAmountField
                            value={formData.advance_amount}
                            onChange={handleFormChange}
                            maxRequestable={maxRequestable}
                            bindingConstraint={headroom?.binding_constraint}
                            serverError={formErrors.advance_amount}
                            disabled={Boolean(approvedPayrollRunId) || periodBlocked}
                        />
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Reason for Advance</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="reason"
                                value={formData.reason}
                                onChange={handleFormChange}
                                placeholder="Specify the reason for salary advance..."
                            />
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="remarks"
                                value={formData.remarks}
                                onChange={handleFormChange}
                                placeholder="Additional notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
                </AdvanceFormLayout>
            </Form>
        </AppModal>
    );
};

export default EditSalaryAdvanceModal;
