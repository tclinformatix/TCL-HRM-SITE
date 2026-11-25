import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap';
import { formatCurrency } from '@/utils/numberFormatter';
import { ActionRow, EmptyState, MethodField, NumberField, ResultTile } from './CalculatorFields';

const InstallmentTab = ({ data, errors, onInput, result, onCalculate, onClear, loading, canCalculate }) => (
    <Row className="g-3">
        <Col lg={5}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Loan Installment Calculator</CardTitle></CardHeader>
                <CardBody>
                    <NumberField name="loan_amount" label="Loan Amount" value={data.loan_amount} error={errors.loan_amount} onChange={onInput} step="0.01" min="0" placeholder="e.g. 100000" />
                    <NumberField name="interest_rate" label="Annual Interest Rate (%)" value={data.interest_rate} error={errors.interest_rate} onChange={onInput} step="0.01" min="0" max="100" placeholder="e.g. 12" />
                    <NumberField name="total_installments" label="Total Installments" value={data.total_installments} error={errors.total_installments} onChange={onInput} min="1" max="600" placeholder="e.g. 24" />
                    <MethodField value={data.calculation_method} onChange={onInput} />
                    <ActionRow onCalculate={onCalculate} onClear={onClear} label="Calculate" icon="solar:calculator-broken" loading={loading} canCalculate={canCalculate} />
                </CardBody>
            </Card>
        </Col>
        <Col lg={7}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Calculation Result</CardTitle></CardHeader>
                <CardBody>
                    {result ? (
                        <>
                            <Row className="g-3 mb-3">
                                <Col md={6}><ResultTile label="Monthly Installment" value={formatCurrency(result.installment_amount)} variant="primary" /></Col>
                                <Col md={6}><ResultTile label="Total Payable" value={formatCurrency(result.total_payable)} variant="success" /></Col>
                                <Col md={6}><ResultTile label="Total Interest" value={formatCurrency(result.total_interest)} variant="warning" /></Col>
                                <Col md={6}><ResultTile label="Effective Rate" value={`${Number(result.effective_rate || 0).toFixed(2)}%`} /></Col>
                            </Row>
                            <div className="border rounded p-3 fs-13" style={{ background: 'var(--bs-tertiary-bg)' }}>
                                <div className="d-flex justify-content-between"><span className="text-muted">Loan Amount</span><span className="font-monospace">{formatCurrency(result.loan_amount)}</span></div>
                                <div className="d-flex justify-content-between"><span className="text-muted">Annual Rate</span><span className="font-monospace">{Number(result.interest_rate || 0).toFixed(2)}%</span></div>
                                <div className="d-flex justify-content-between"><span className="text-muted">Installments</span><span className="font-monospace">{result.total_installments}</span></div>
                                <div className="d-flex justify-content-between"><span className="text-muted">Method</span><span className="text-capitalize">{result.calculation_method}</span></div>
                            </div>
                        </>
                    ) : (
                        <EmptyState icon="solar:calculator-broken" title="No calculation yet" message="Enter the loan details and press Calculate." />
                    )}
                </CardBody>
            </Card>
        </Col>
    </Row>
);

export default InstallmentTab;
