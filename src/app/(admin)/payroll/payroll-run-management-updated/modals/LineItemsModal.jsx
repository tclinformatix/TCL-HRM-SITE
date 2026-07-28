'use client';

import React from 'react';
import { Modal, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatLineItemType = (type) => {
    if (!type) return { text: 'Other', className: 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-10' };
    const upper = type.toUpperCase();
    if (upper.includes('ABSENT-DEDUCTION') || upper.includes('ABSENT_DEDUCTION')) {
        return { text: 'Absent Deduction', className: 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-10' };
    }
    if (upper.includes('LATE-DEDUCTION') || upper.includes('LATE_DEDUCTION')) {
        return { text: 'Late Deduction', className: 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-10' };
    }
    if (upper.includes('BONUS')) {
        return { text: 'Bonus', className: 'bg-success bg-opacity-10 text-success border border-success border-opacity-10' };
    }
    if (upper.includes('EXEMPTION')) {
        return { text: 'Exemption', className: 'bg-info bg-opacity-10 text-info border border-info border-opacity-10' };
    }
    if (upper.includes('TAX')) {
        return { text: 'Tax', className: 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-10' };
    }
    if (upper.includes('DEDUCTION')) {
        return { text: 'Deduction', className: 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-10' };
    }
    const cleanText = type.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return { text: cleanText, className: 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-10' };
};

export const LineItemsModal = ({
    show,
    onHide,
    employeeName,
    lineItems,
    formatCurrency,
    parseProgressiveTaxBreakdown
}) => {
    return (
        <Modal
            show={show}
            onHide={onHide}
            size="xl"
            centered
        >
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:list-broken" className="me-2" />
                    Payroll Line Items - {employeeName}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {lineItems && lineItems.length > 0 ? (
                    <div className="table-responsive" style={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <table className="table table-hover mb-0 align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th style={{ width: '130px', padding: '12px 16px' }}>Type</th>
                                    <th style={{ padding: '12px 16px' }}>Description & Details</th>
                                    <th style={{ width: '220px', padding: '12px 16px' }}>Formula</th>
                                    <th style={{ width: '150px', padding: '12px 16px', textAlign: 'right' }}>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lineItems.map((item, index) => {
                                    const isDeduction = item.line_item_type.toUpperCase().includes('DEDUCTION') || item.line_item_type.toUpperCase().includes('TAX');
                                    const formatted = formatLineItemType(item.line_item_type);
                                    return (
                                        <tr key={item.id || index}>
                                            {/* 1. Type Badge */}
                                            <td style={{ padding: '12px 16px' }}>
                                                <Badge className={`${formatted.className} fw-semibold`} style={{ fontSize: '10px', padding: '4px 8px', borderRadius: '4px' }}>
                                                    {formatted.text}
                                                </Badge>
                                            </td>

                                            {/* 2. Description & Details */}
                                            <td style={{ padding: '12px 16px' }}>
                                                <div className="fw-semibold text-dark" style={{ fontSize: '13px' }}>
                                                    {item.line_item_type === 'PROGRESSIVE TAX' ? 'Progressive Tax Calculation' : item.description}
                                                </div>
                                                {item.explanation && (
                                                    <div className="text-muted mt-1" style={{ fontSize: '11px', lineHeight: '1.4', maxWidth: '600px' }}>
                                                        {item.explanation}
                                                    </div>
                                                )}
                                                
                                                {/* Nested Progressive Tax Table */}
                                                {item.line_item_type === 'PROGRESSIVE TAX' && item.description.includes('Total breakdown') && (
                                                    <div className="mt-2" style={{ maxWidth: '500px' }}>
                                                        {(() => {
                                                            const breakdown = parseProgressiveTaxBreakdown(item.description);
                                                            if (breakdown && Array.isArray(breakdown)) {
                                                                return (
                                                                    <table className="table table-sm table-bordered mb-0 align-middle" style={{ fontSize: '10px' }}>
                                                                        <thead className="table-light">
                                                                            <tr>
                                                                                <th>Bracket</th>
                                                                                <th className="text-center">Rate</th>
                                                                                <th className="text-end">Taxable</th>
                                                                                <th className="text-end">Tax</th>
                                                                            </tr>
                                                                        </thead>
                                                                        <tbody>
                                                                            {breakdown.map((bracket, idx) => (
                                                                                <tr key={idx}>
                                                                                    <td>
                                                                                        <div className="fw-medium text-dark">{bracket.bracket_name}</div>
                                                                                        <small className="text-muted">
                                                                                            {formatCurrency(bracket.min_amount)} - {formatCurrency(bracket.max_amount)}
                                                                                        </small>
                                                                                    </td>
                                                                                    <td className="text-center fw-medium text-dark">
                                                                                        {(parseFloat(bracket.tax_rate)).toFixed(1)}%
                                                                                    </td>
                                                                                    <td className="text-end font-monospace">
                                                                                        {formatCurrency(bracket.taxable_amount)}
                                                                                    </td>
                                                                                    <td className="text-end font-monospace">
                                                                                        <span className={parseFloat(bracket.tax_amount) > 0 ? 'text-danger fw-semibold' : 'text-muted'}>
                                                                                            {formatCurrency(bracket.tax_amount)}
                                                                                        </span>
                                                                                    </td>
                                                                                </tr>
                                                                            ))}
                                                                        </tbody>
                                                                        <tfoot className="table-light">
                                                                            <tr className="fw-bold">
                                                                                <td colSpan="3" className="text-dark">Total Tax:</td>
                                                                                <td className="text-end text-danger font-monospace">
                                                                                    {formatCurrency(breakdown.reduce((sum, b) => sum + parseFloat(b.tax_amount || 0), 0))}
                                                                                </td>
                                                                            </tr>
                                                                        </tfoot>
                                                                    </table>
                                                                );
                                                            }
                                                            return null;
                                                        })()}
                                                    </div>
                                                )}
                                            </td>

                                            {/* 3. Formula */}
                                            <td style={{ padding: '12px 16px' }}>
                                                {item.formula ? (
                                                    <code className="p-1 px-2 rounded font-monospace" style={{ fontSize: '10px', backgroundColor: '#fffdf5', border: '1px solid #fef3c7', color: '#78350f', display: 'inline-block', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                                                        {item.formula}
                                                    </code>
                                                ) : (
                                                    <span className="text-muted">—</span>
                                                )}
                                            </td>

                                            {/* 4. Amount */}
                                            <td className="text-end font-monospace" style={{ padding: '12px 16px' }}>
                                                <span className={`fw-bold ${isDeduction ? 'text-danger' : 'text-success'}`} style={{ fontSize: '14px' }}>
                                                    {isDeduction ? '-' : '+'} {formatCurrency(item.amount)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <IconifyIcon icon="solar:file-broken" className="fs-48 text-muted mb-3" />
                        <h6 className="text-muted">No Line Items Found</h6>
                        <p className="text-muted mb-0">This employee has no detailed line items for this payroll period.</p>
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <div className="d-flex justify-content-between align-items-center w-100">
                    <div className="text-muted">
                        <small>
                            Employee: <strong>{employeeName}</strong>
                            {lineItems && (
                                <span className="ms-3">
                                    Total Items: <strong>{lineItems.length}</strong>
                                </span>
                            )}
                        </small>
                    </div>
                    <button
                        type="button"
                        className="btn btn-secondary px-3"
                        onClick={onHide}
                        style={{ borderRadius: '6px' }}
                    >
                        Close
                    </button>
                </div>
            </Modal.Footer>
        </Modal>
    );
};

export default LineItemsModal;
