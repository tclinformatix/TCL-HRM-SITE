import { Card, CardBody, CardHeader, CardTitle, Col, Form, Row } from 'react-bootstrap';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { ActionRow, EmptyState, FieldError, NumberField, ResultTile } from './CalculatorFields';

const SettlementTab = ({ data, errors, onInput, onSelect, result, onCalculate, onClear, loading, canCalculate, loanField }) => (
    <Row className="g-3">
        <Col lg={5}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Early Settlement Calculator</CardTitle></CardHeader>
                <CardBody>
                    <Form.Group className="mb-3">
                        <UniversalSearchableDropdown
                            label="Loan"
                            required
                            name="loan_id"
                            options={loanField?.options || []}
                            fetchOptions={loanField?.fetchOptions}
                            hasMore={loanField?.hasMore}
                            nextUrl={loanField?.nextUrl}
                            disabled={loanField?.disabled}
                            value={data.loan_id}
                            onChange={(e) => onSelect('loan_id', e.target.value)}
                            placeholder="Search a disbursed or active loan"
                            isInvalid={!!errors.loan_id}
                        />
                        <FieldError error={errors.loan_id} />
                    </Form.Group>

                    <Form.Group className="mb-3">
                        <Form.Label>Settlement Date <span className="text-danger">*</span></Form.Label>
                        <UniversalDatePicker
                            type="date"
                            name="settlement_date"
                            value={data.settlement_date}
                            onChange={onInput}
                            isInvalid={!!errors.settlement_date}
                        />
                        <FieldError error={errors.settlement_date} />
                    </Form.Group>

                    <NumberField name="penalty_rate" label="Penalty Rate (%)" value={data.penalty_rate} onChange={onInput} required={false} step="0.01" min="0" max="100" />

                    <ActionRow onCalculate={onCalculate} onClear={onClear} label="Calculate" icon="solar:banknote-2-broken" loading={loading} canCalculate={canCalculate} />
                </CardBody>
            </Card>
        </Col>
        <Col lg={7}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Settlement Calculation</CardTitle></CardHeader>
                <CardBody>
                    {result ? (
                        <>
                            <Row className="g-3 mb-3">
                                <Col md={4}><ResultTile label="Remaining Principal" value={formatCurrency(result.remaining_principal)} /></Col>
                                <Col md={4}><ResultTile label="Accrued Interest" value={formatCurrency(result.accrued_interest)} variant="warning" /></Col>
                                <Col md={4}><ResultTile label="Penalty" value={formatCurrency(result.penalty_amount)} variant="danger" /></Col>
                            </Row>
                            <ResultTile label="Total Settlement Amount" value={formatCurrency(result.total_settlement_amount)} variant="primary" />
                            <div className="text-muted fs-12 mt-2">
                                Settlement date {formatDate(result.settlement_date, '—')} ·
                                {' '}{result.days_since_last_payment} days since the last payment.
                            </div>
                        </>
                    ) : (
                        <EmptyState icon="solar:banknote-2-broken" title="No settlement calculation" message="Select a loan and press Calculate." />
                    )}
                </CardBody>
            </Card>
        </Col>
    </Row>
);

export default SettlementTab;
