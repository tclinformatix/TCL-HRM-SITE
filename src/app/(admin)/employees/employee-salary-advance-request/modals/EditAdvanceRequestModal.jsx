
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { employeeSalaryAdvanceRequestApi } from '../utils/employeeSalaryAdvanceRequestApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';

const EditAdvanceRequestModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {}
}) => {
    const [formData, setFormData] = useState({
        advance_amount: '',
        advance_date: '',
        recovery_start_period: '',
        reason: '',
        remarks: ''
    });
    const [confirming, setConfirming] = useState(false);

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        employeeSalaryAdvanceRequestApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            pay_period: {
                dependsOn: 'company',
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
    // locks the form and points to an early payout for that run.
    const selectedPeriod = (payPeriodField?.options || []).find(
        (o) => String(o.value) === String(formData.recovery_start_period)
    );
    const approvedPayrollRunId = selectedPeriod?.approved_payroll_run_id;

    // This draft's own amount is excluded, so editing it does not count against itself.
    const headroomState = useAdvanceHeadroom({
        fetcher: ({ period, exclude }) => employeeSalaryAdvanceRequestApi.getAdvanceHeadroom({
            recoveryStartPeriod: period, excludeAdvance: exclude,
        }),
        params: { period: formData.recovery_start_period, exclude: record?.id },
        enabled: show && Boolean(formData.recovery_start_period),
    });
    const headroom = headroomState.data?.headroom;
    const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
    const overCap = maxRequestable !== null && Number(formData.advance_amount || 0) > maxRequestable;
    const periodBlocked = Boolean(headroomState.data) && !headroom;
    // Raised with instalments before advances became single-period; saving converts it.
    const legacyInstallments = Number(record?.recovery_installments || 1) > 1;

    const buildEarlyPayoutHref = () => {
        const params = new URLSearchParams();
        if (preselectedCompany) params.set('company', preselectedCompany);
        params.set('early_payout_run', approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '');
        if (formData.reason?.trim()) params.set('early_payout_reason', formData.reason.trim());
        if (formData.remarks?.trim()) params.set('early_payout_remarks', formData.remarks.trim());
        return `/salary/my-early-payouts?${params.toString()}`;
    };

    useEffect(() => {
        if (show && record) {
            handleClearFilters();
            setFormData({
                advance_amount: record.advance_amount || '',
                advance_date: record.advance_date || '',
                recovery_start_period: record.recovery_start_period || record.recovery_period_id || '',
                reason: record.reason || '',
                remarks: record.remarks || ''
            });
        }
    }, [show, record, handleClearFilters]);

    useEffect(() => {
        const errorMsg = formErrors?.error || 
                         (Array.isArray(formErrors?.non_field_errors) ? formErrors.non_field_errors[0] : formErrors?.non_field_errors) || 
                         formErrors?.detail;
        if (errorMsg) {
            showToast(errorMsg, 'danger');
        }
    }, [formErrors]);

    // Feed current recovery_start_period as preselected pay_period filter value once payPeriodField is populated
    useEffect(() => {
        if (show && record && payPeriodField && record.recovery_start_period) {
            handleFilterChange('pay_period_id', String(record.recovery_start_period));
        }
    }, [show, record, payPeriodField]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;

        if (name === 'advance_amount') {
            if (value.includes('.')) {
                const parts = value.split('.');
                if (parts[1] && parts[1].length > 2) {
                    return;
                }
            }
        }

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (approvedPayrollRunId || periodBlocked || overCap) return;

        // Local Validation
        if (!formData.advance_amount || parseFloat(formData.advance_amount) <= 0) {
            showToast('Advance amount must be greater than zero.', 'danger');
            return;
        }
        if (!formData.advance_date) {
            showToast('Advance date is required.', 'danger');
            return;
        }
        if (!formData.recovery_start_period) {
            showToast('Recovery start period is required.', 'danger');
            return;
        }
        if (!formData.reason || !formData.reason.trim()) {
            showToast('Reason is required.', 'danger');
            return;
        }

        setConfirming(true);
    };

    // Validation first, confirmation second — see CreateEmployeeLoanModal.
    const handleConfirmedSubmit = () => {
        setConfirming(false);
        onSubmit(record.id, {
            advance_amount: parseFloat(formData.advance_amount),
            advance_date: formData.advance_date,
            recovery_installments: 1,
            recovery_start_period: String(formData.recovery_start_period),
            reason: formData.reason,
            remarks: formData.remarks || ''
        });
    };

    const isSubmitDisabled = submitting ||
        Boolean(approvedPayrollRunId) || periodBlocked || overCap || headroomState.loading ||
        !formData.advance_amount || 
        !formData.advance_date || 
        !formData.recovery_start_period || 
        !formData.reason.trim();

    return (
        <>
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Advance Request"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Updating..." : "Update Request"}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
            dialogClassName={confirming ? 'd-none' : ''}
            backdrop={confirming ? false : 'static'}
        >
            <Form onSubmit={handleSubmit}>
                <AdvanceFormLayout
                    aside={(
                        <AdvanceLimitAside
                            ready={Boolean(formData.recovery_start_period)}
                            prompt="Choose the pay period the advance is repaid from to see how much you can request."
                            headroomState={headroomState}
                            amount={formData.advance_amount}
                            periodName={selectedPeriod?.period_name}
                            approvedPayrollRunId={approvedPayrollRunId}
                            earlyPayoutHref={buildEarlyPayoutHref()}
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
                                    handleFilterChange('pay_period_id', e.target.value);
                                }}
                                placeholder={payPeriodField?.loading ? "Loading Pay Periods..." : "Select Pay Period"}
                                name="recovery_start_period"
                                showIcon={false}
                                disabled={payPeriodField?.loading}
                                isInvalid={!!formErrors.recovery_start_period}
                            />
                            {formErrors.recovery_start_period && (
                                <Form.Control.Feedback type="invalid" className="d-block">
                                    {formErrors.recovery_start_period[0] || formErrors.recovery_start_period}
                                </Form.Control.Feedback>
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
                                required
                                isInvalid={!!formErrors.advance_date}
                            />
                            {formErrors.advance_date && (
                                <Form.Control.Feedback type="invalid" className="d-block">
                                    {formErrors.advance_date[0] || formErrors.advance_date}
                                </Form.Control.Feedback>
                            )}
                        </Form.Group>
                    </Col>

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
                            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="reason"
                                value={formData.reason}
                                onChange={handleFormChange}
                                placeholder="Enter the reason for requesting salary advance..."
                                required
                                isInvalid={!!formErrors.reason}
                            />
                            {formErrors.reason && (
                                <Form.Control.Feedback type="invalid" className="d-block">
                                    {formErrors.reason[0] || formErrors.reason}
                                </Form.Control.Feedback>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Remarks (Optional)</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="remarks"
                                value={formData.remarks}
                                onChange={handleFormChange}
                                placeholder="Additional remarks or notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
                </AdvanceFormLayout>
            </Form>
        </AppModal>

        <ActionConfirmModal
            show={confirming}
            onHide={() => setConfirming(false)}
            onConfirm={handleConfirmedSubmit}
            actionName="Update Request"
            actionTimeName="Updating..."
            variant="primary"
            icon="solar:diskette-broken"
            submitting={submitting}
            // Still a draft after saving, so it stays editable.
            irreversible={false}
            message={`Save this advance request at ${formatCurrency(formData.advance_amount || 0)}, repaid in full from your ${selectedPeriod?.period_name || 'chosen period'} salary?`}
        />
        </>
    );
};

export default EditAdvanceRequestModal;
