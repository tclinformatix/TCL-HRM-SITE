'use client';

import { Card, CardBody, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatNumber } from '@/utils/numberFormatter';

const formatQuantity = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const formatCost = (value) => formatNumber(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

const BudgetGrandTotalCard = ({ grandTotal, totalRecords, loading = false }) => {
    if (loading || !grandTotal) return null;

    return (
        <Card className="mb-3 border-0 shadow-sm animate__animated animate__fadeIn">
            <CardBody className="py-2">
                <div className="d-flex align-items-center flex-wrap gap-3">
                    <span className="d-flex align-items-center gap-2 fw-semibold text-dark">
                        <IconifyIcon icon="solar:clipboard-list-broken" className="fs-18 text-primary" />
                        Budget Items
                        <Badge bg="primary" className="bg-opacity-10 text-primary fw-normal">
                            {totalRecords}
                        </Badge>
                    </span>
                    <div className="vr mx-1" />
                    <span className="text-uppercase text-muted fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.07em' }}>
                        Grand Total
                    </span>
                    <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                        Quantity:{' '}
                        <strong className="text-dark">{formatQuantity(grandTotal.total_quantity)}</strong>
                    </span>
                    <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                        Before VAT:{' '}
                        <strong className="text-primary">{formatCost(grandTotal.grand_total_before_vat_addition)}</strong>
                    </span>
                    <span className="text-muted" style={{ fontSize: '0.92rem' }}>
                        After VAT:{' '}
                        <strong className="text-primary">{formatCost(grandTotal.grand_total_after_vat_addition)}</strong>
                    </span>
                </div>
            </CardBody>
        </Card>
    );
};

export default BudgetGrandTotalCard;
