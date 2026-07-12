'use client';

import { Alert, Card, CardBody, CardHeader, Col, Row, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const Field = ({ label, children }) => (
    <Col lg md={4} sm={6} xs={12}>
        <div className="mb-3 mb-lg-0">
            <small className="d-block mb-1 text-uppercase text-muted"
                style={{
 fontSize: '0.7rem',
letterSpacing: '0.06em' 
}}>
                {label}
            </small>
            <div className="fw-semibold text-dark fs-5">{children ?? <span className="text-muted">—</span>}</div>
        </div>
    </Col>
);

const BudgetSummarySection = ({ estimatedCost, grandTotal, remainingAmount }) => {
    const isNegative = remainingAmount < 0;

    return (
        <Card className="mb-3 border-0 shadow-none bg-light bg-opacity-40">
            <CardHeader className="py-2 border-0 bg-transparent">
                <div className="d-flex align-items-center justify-content-between">
                    <span className="fw-semibold d-flex align-items-center gap-2 text-dark fs-16">
                        <IconifyIcon icon="solar:calculator-broken" className="fs-18 text-info" />
                        Budgeting Summary
                    </span>
                </div>
            </CardHeader>
            <CardBody className="py-3 pt-0">
                <Row className="align-items-center g-3">
                    <Field label="Total BOQ Estimated Cost">
                        {estimatedCost !== undefined && estimatedCost !== null ? (
                            <span className="text-dark font-monospace">
                                {Number(estimatedCost).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                            </span>
                        ) : '—'}
                    </Field>

                    <Field label="Planned Total (Before VAT)">
                        {grandTotal?.grand_total_before_vat_addition !== undefined && grandTotal?.grand_total_before_vat_addition !== null ? (
                            <span className="text-primary font-monospace">
                                {Number(grandTotal.grand_total_before_vat_addition).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                            </span>
                        ) : '—'}
                    </Field>

                    <Field label="Planned Total (After VAT)">
                        {grandTotal?.grand_total_after_vat_addition !== undefined && grandTotal?.grand_total_after_vat_addition !== null ? (
                            <span className="text-primary font-monospace">
                                {Number(grandTotal.grand_total_after_vat_addition).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                            </span>
                        ) : '—'}
                    </Field>

                    <Field label="Total Allocated Quantity">
                        {grandTotal?.total_quantity !== undefined && grandTotal?.total_quantity !== null ? (
                            <span className="text-dark font-monospace">
                                {Number(grandTotal.total_quantity).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                            </span>
                        ) : '—'}
                    </Field>

                    <Field label="Remaining BOQ Estimated Cost">
                        <span className={`font-monospace ${isNegative ? 'text-danger fw-bold' : 'text-success fw-bold'}`}>
                            {remainingAmount !== undefined && remainingAmount !== null ? (
                                <>
                                    {isNegative ? '-' : ''}
                                    {Number(Math.abs(remainingAmount)).toLocaleString(undefined, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}
                                </>
                            ) : '—'}
                        </span>
                        {isNegative && (
                            <Badge bg="danger" className="bg-opacity-10 text-danger ms-2 fw-normal fs-12 align-middle">
                                Over Budget
                            </Badge>
                        )}
                    </Field>
                </Row>

                {isNegative && (
                    <Alert variant="danger" className="mt-3 mb-0 py-2 d-flex align-items-center gap-2">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18 text-danger" />
                        <div>
                            <strong>Warning:</strong> The allocated budget (Grand Total) exceeds the BOQ Estimated Cost.
                        </div>
                    </Alert>
                )}
            </CardBody>
        </Card>
    );
};

export default BudgetSummarySection;
