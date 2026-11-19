import { Alert, Badge, Card, CardBody, CardHeader, CardTitle, Col, Form, Row } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { ActionRow, EmptyState, FieldError, NumberField, ResultTile } from './CalculatorFields';

/** Option-backed select for a dependency-dropdown field (server-side search and paging). */
const LookupSelect = ({ field, label, name, value, error, onSelect, placeholder }) => (
    <Form.Group className="mb-3">
        <UniversalSearchableDropdown
            label={label}
            required
            name={name}
            options={field?.options || []}
            fetchOptions={field?.fetchOptions}
            hasMore={field?.hasMore}
            nextUrl={field?.nextUrl}
            disabled={field?.disabled}
            value={value}
            onChange={(e) => onSelect(name, e.target.value)}
            placeholder={placeholder}
            isInvalid={!!error}
        />
        <FieldError error={error} />
    </Form.Group>
);

const loanTypeLimit = (type) => (type?.max_loan_calculation_type === 'PERCENTAGE'
    ? `${Number(type.max_loan_percentage)}% of salary`
    : formatCurrency(type?.max_loan_amount));

const EligibilityTab = ({
    data, errors, onInput, onSelect, result, onCalculate, onClear, loading, canCalculate,
    employeeField, loanTypeField, selectedLoanType, canApply, onApply,
}) => {
    const maxInstallments = selectedLoanType?.max_repayment_period_months;

    return (
        <Row className="g-3">
            <Col lg={5}>
                <Card className="border shadow-none h-100">
                    <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Loan Eligibility Check</CardTitle></CardHeader>
                    <CardBody>
                        <LookupSelect field={employeeField} label="Employee" name="employee_id" value={data.employee_id} error={errors.employee_id} onSelect={onSelect} placeholder="Search and select employee" />
                        <LookupSelect field={loanTypeField} label="Loan Type" name="loan_type_id" value={data.loan_type_id} error={errors.loan_type_id} onSelect={onSelect} placeholder="Select loan type" />

                        {selectedLoanType && (
                            <div className="border rounded p-2 mb-3 fs-12" style={{ background: 'var(--bs-tertiary-bg)' }}>
                                <Row className="g-2">
                                    <Col xs={4}><span className="text-muted d-block">Max Amount</span><strong>{loanTypeLimit(selectedLoanType)}</strong></Col>
                                    <Col xs={4}><span className="text-muted d-block">Max Period</span><strong>{maxInstallments} months</strong></Col>
                                    <Col xs={4}><span className="text-muted d-block">Interest</span><strong>{selectedLoanType.interest_rate}%</strong></Col>
                                </Row>
                            </div>
                        )}

                        <NumberField name="requested_amount" label="Requested Amount" value={data.requested_amount} error={errors.requested_amount} onChange={onInput} step="0.01" min="0" />
                        <NumberField name="total_installments" label="Total Installments" value={data.total_installments} error={errors.total_installments} onChange={onInput} min="1" max={maxInstallments || 600} />

                        <ActionRow onCalculate={onCalculate} onClear={onClear} label="Check Eligibility" icon="solar:user-check-broken" loading={loading} canCalculate={canCalculate} />
                    </CardBody>
                </Card>
            </Col>
            <Col lg={7}>
                <Card className="border shadow-none h-100">
                    <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Eligibility Result</CardTitle></CardHeader>
                    <CardBody>
                        {result ? (
                            <>
                                <div className="text-center mb-3">
                                    <IconifyIcon
                                        icon={result.eligible ? 'solar:check-circle-bold' : 'solar:close-circle-bold'}
                                        className={`fs-1 d-block mx-auto ${result.eligible ? 'text-success' : 'text-danger'}`}
                                    />
                                    <h5 className={`mt-2 ${result.eligible ? 'text-success' : 'text-danger'}`}>
                                        {result.eligible ? 'Eligible for Loan' : 'Not Eligible'}
                                    </h5>
                                </div>

                                <Row className="g-3 mb-3">
                                    <Col md={4}><ResultTile label="Recommended Amount" value={formatCurrency(result.recommended_amount)} variant="primary" /></Col>
                                    <Col md={4}><ResultTile label="Estimated Installment" value={formatCurrency(result.estimated_installment)} /></Col>
                                    <Col md={4}><ResultTile label="Monthly Obligations" value={formatCurrency(result.total_monthly_obligations)} variant="warning" /></Col>
                                </Row>

                                <div className="border rounded overflow-hidden mb-3">
                                    <div className="px-3 py-2 border-bottom fw-bold fs-13">Eligibility Checks</div>
                                    {(result.checks || []).map((check, index) => (
                                        <div key={index} className="d-flex align-items-start justify-content-between gap-3 px-3 py-2 border-bottom">
                                            <div>
                                                <div className="fw-medium fs-13">{check.check}</div>
                                                <small className="text-muted">{check.message}</small>
                                            </div>
                                            <Badge bg={check.passed ? 'success-subtle' : 'danger-subtle'} className={`text-${check.passed ? 'success' : 'danger'} fw-semibold flex-shrink-0`}>
                                                {check.passed ? 'Passed' : 'Failed'}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>

                                {result.eligible && canApply && (
                                    <AppButton variant="primary" icon="solar:file-check-broken" onClick={onApply}>
                                        Apply for This Loan
                                    </AppButton>
                                )}
                                {result.eligible && !canApply && (
                                    <Alert variant="light" className="mb-0 fs-13">
                                        This employee is eligible. You do not have permission to raise the application yourself.
                                    </Alert>
                                )}
                            </>
                        ) : (
                            <EmptyState icon="solar:user-check-broken" title="No eligibility check" message="Select an employee and a loan type to check eligibility." />
                        )}
                    </CardBody>
                </Card>
            </Col>
        </Row>
    );
};

export default EligibilityTab;
