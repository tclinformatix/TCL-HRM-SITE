import { Card, CardBody, CardHeader, CardTitle, Col, Form, Row, Table } from 'react-bootstrap';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import { ActionRow, EmptyState, FieldError, MethodField, NumberField, ResultTile } from './CalculatorFields';

const ScheduleTab = ({ data, errors, onInput, result, onCalculate, onClear, loading, canCalculate }) => (
    <Row className="g-3">
        <Col lg={4}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Generate Amortization Schedule</CardTitle></CardHeader>
                <CardBody>
                    <NumberField name="loan_amount" label="Loan Amount" value={data.loan_amount} error={errors.loan_amount} onChange={onInput} step="0.01" min="0" />
                    <NumberField name="interest_rate" label="Annual Interest Rate (%)" value={data.interest_rate} error={errors.interest_rate} onChange={onInput} step="0.01" min="0" max="100" />
                    <NumberField name="total_installments" label="Total Installments" value={data.total_installments} error={errors.total_installments} onChange={onInput} min="1" max="600" />
                    <Form.Group className="mb-3">
                        <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                        <UniversalDatePicker
                            type="date"
                            name="start_date"
                            value={data.start_date}
                            onChange={onInput}
                            isInvalid={!!errors.start_date}
                        />
                        <FieldError error={errors.start_date} />
                    </Form.Group>
                    <MethodField value={data.calculation_method} onChange={onInput} />
                    <ActionRow onCalculate={onCalculate} onClear={onClear} label="Generate" icon="solar:calendar-broken" loading={loading} canCalculate={canCalculate} />
                </CardBody>
            </Card>
        </Col>
        <Col lg={8}>
            <Card className="border shadow-none h-100">
                <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Amortization Schedule</CardTitle></CardHeader>
                <CardBody>
                    {result ? (
                        <>
                            <Row className="g-3 mb-3">
                                <Col md={3}><ResultTile label="Total Payable" value={formatCurrency(result.summary.total_payable)} variant="primary" /></Col>
                                <Col md={3}><ResultTile label="Total Interest" value={formatCurrency(result.summary.total_interest)} variant="warning" /></Col>
                                <Col md={3}><ResultTile label="Monthly Installment" value={formatCurrency(result.summary.monthly_installment)} variant="success" /></Col>
                                <Col md={3}><ResultTile label="Installments" value={result.schedule.length} variant="info" /></Col>
                            </Row>
                            <div className="table-responsive border rounded" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                                <Table hover size="sm" className="mb-0 align-middle fs-13">
                                    <thead className="table-light position-sticky top-0">
                                        <tr>
                                            <th style={{ width: '56px' }}>#</th>
                                            <th>Due Date</th>
                                            <th className="text-end">Installment</th>
                                            <th className="text-end">Principal</th>
                                            <th className="text-end">Interest</th>
                                            <th className="text-end">Balance</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.schedule.map((item) => (
                                            <tr key={item.installment_number}>
                                                <td className="text-muted">{item.installment_number}</td>
                                                <td>{formatDate(item.due_date, '—')}</td>
                                                <td className="text-end font-monospace fw-semibold">{formatCurrency(item.installment_amount)}</td>
                                                <td className="text-end font-monospace">{formatCurrency(item.principal_amount)}</td>
                                                <td className="text-end font-monospace text-warning">{formatCurrency(item.interest_amount)}</td>
                                                <td className="text-end font-monospace">{formatCurrency(item.balance_after)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </>
                    ) : (
                        <EmptyState icon="solar:calendar-broken" title="No schedule generated" message="Enter the loan details and press Generate." />
                    )}
                </CardBody>
            </Card>
        </Col>
    </Row>
);

export default ScheduleTab;
