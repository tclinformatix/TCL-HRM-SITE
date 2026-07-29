'use client';

import React from 'react';
import { Badge } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const formatLineItemType = (type) => {
    if (!type) return { text: 'Other', className: 'badge-other' };
    const upper = type.toUpperCase();
    if (upper.includes('ABSENT-DEDUCTION') || upper.includes('ABSENT_DEDUCTION')) {
        return { text: 'Absent Deduction', className: 'badge-deduction' };
    }
    if (upper.includes('LATE-DEDUCTION') || upper.includes('LATE_DEDUCTION')) {
        return { text: 'Late Deduction', className: 'badge-deduction' };
    }
    if (upper.includes('BONUS')) {
        return { text: 'Bonus', className: 'badge-bonus' };
    }
    if (upper.includes('EXEMPTION')) {
        return { text: 'Exemption', className: 'badge-exemption' };
    }
    if (upper.includes('TAX')) {
        return { text: 'Tax', className: 'badge-tax' };
    }
    if (upper.includes('DEDUCTION')) {
        return { text: 'Deduction', className: 'badge-deduction' };
    }
    const cleanText = type.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return { text: cleanText, className: 'badge-other' };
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
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:list-broken" />
                    <span>Payroll Line Items - {employeeName}</span>
                </span>
            }
            size="xl"
            centered={true}
            showFooter={true}
            showSubmit={false}
            cancelLabel="Close"
            extraFooterContent={
                <div className="text-muted flex-grow-1 select-none">
                    <small>
                        Employee: <strong className="text-dark">{employeeName}</strong>
                        {lineItems && (
                            <span className="ms-3">
                                Total Items: <strong className="text-dark">{lineItems.length}</strong>
                            </span>
                        )}
                    </small>
                </div>
            }
        >
            <style dangerouslySetInnerHTML={{ __html: `
                .line-items-table {
                    border-collapse: separate;
                    border-spacing: 0;
                    width: 100%;
                }
                .line-items-table th {
                    background-color: #f8fafc !important;
                    border-bottom: 2px solid #e2e8f0 !important;
                    color: #334155 !important;
                    font-weight: 600 !important;
                    font-size: 11.5px !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.05em !important;
                    padding: 14px 20px !important;
                }
                .line-items-table td {
                    padding: 16px 20px !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                    font-size: 13.5px !important;
                    color: #334155 !important;
                }
                .line-items-table tr {
                    transition: all 0.15s ease !important;
                }
                .line-items-table tr:hover {
                    background-color: #f8fafc !important;
                }
                .line-items-table .badge {
                    font-size: 10.5px !important;
                    font-weight: 600 !important;
                    padding: 6px 10px !important;
                    letter-spacing: 0.02em !important;
                    border-radius: 6px !important;
                }
                .formula-code {
                    font-family: Consolas, "Roboto Mono", "Courier New", monospace !important;
                    font-size: 11.5px !important;
                    background-color: #fffbeb !important;
                    color: #b45309 !important;
                    border: 1px solid #fde68a !important;
                    border-radius: 6px !important;
                    padding: 6px 12px !important;
                    display: inline-block !important;
                    line-height: 1.4 !important;
                    font-weight: 500 !important;
                }
                .amount-text {
                    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, sans-serif !important;
                    font-variant-numeric: tabular-nums !important;
                    font-weight: 700 !important;
                    font-size: 15px !important;
                }
                .tax-bracket-table {
                    border-collapse: collapse !important;
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 8px !important;
                    overflow: hidden !important;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.02) !important;
                    width: 100%;
                }
                .tax-bracket-table th {
                    background-color: #f8fafc !important;
                    color: #475569 !important;
                    font-size: 10.5px !important;
                    padding: 10px 14px !important;
                    border-bottom: 1.5px solid #e2e8f0 !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.03em !important;
                }
                .tax-bracket-table td {
                    padding: 10px 14px !important;
                    font-size: 12.5px !important;
                    border-bottom: 1px solid #f1f5f9 !important;
                }
                .tax-bracket-table .tabular-num {
                    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, sans-serif !important;
                    font-variant-numeric: tabular-nums !important;
                }
                .badge-deduction {
                    background-color: #fff1f2 !important;
                    color: #e11d48 !important;
                    border: 1px solid #ffe4e6 !important;
                }
                .badge-bonus {
                    background-color: #f0fdf4 !important;
                    color: #16a34a !important;
                    border: 1px solid #dcfce7 !important;
                }
                .badge-exemption {
                    background-color: #f0f9ff !important;
                    color: #0284c7 !important;
                    border: 1px solid #e0f2fe !important;
                }
                .badge-tax {
                    background-color: #fffbeb !important;
                    color: #d97706 !important;
                    border: 1px solid #fef3c7 !important;
                }
                .badge-other {
                    background-color: #f8fafc !important;
                    color: #475569 !important;
                    border: 1px solid #e2e8f0 !important;
                }
                .item-title {
                    color: #0f172a !important;
                    font-weight: 600 !important;
                    font-size: 14px !important;
                }
                .item-explanation {
                    color: #475569 !important;
                    font-size: 12.5px !important;
                    line-height: 1.5 !important;
                    max-width: 650px;
                }
            `}} />

            {lineItems && lineItems.length > 0 ? (
                <div className="table-responsive border border-light-subtle rounded-3 shadow-sm bg-white">
                    <table className="line-items-table mb-0 align-middle">
                        <thead>
                            <tr>
                                <th style={{ width: '150px' }}>Type</th>
                                <th>Description & Details</th>
                                <th style={{ width: '260px' }}>Formula</th>
                                <th style={{ width: '160px', textAlign: 'right' }}>Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {lineItems.map((item, index) => {
                                const isDeduction = item.line_item_type.toUpperCase().includes('DEDUCTION') || item.line_item_type.toUpperCase().includes('TAX');
                                const formatted = formatLineItemType(item.line_item_type);
                                return (
                                    <tr key={item.id || index}>
                                        {/* 1. Type Badge */}
                                        <td>
                                            <Badge className={`${formatted.className} fw-semibold`} style={{ borderRadius: '4px' }}>
                                                {formatted.text}
                                            </Badge>
                                        </td>

                                        {/* 2. Description & Details */}
                                        <td>
                                            <div className="item-title">
                                                {item.line_item_type === 'PROGRESSIVE TAX' ? 'Progressive Tax Calculation' : item.description}
                                            </div>
                                            {item.explanation && (
                                                <div className="item-explanation mt-1">
                                                    {item.explanation}
                                                </div>
                                            )}
                                            
                                            {/* Nested Progressive Tax Table */}
                                            {item.line_item_type === 'PROGRESSIVE TAX' && item.description.includes('Total breakdown') && (
                                                <div className="mt-3" style={{ maxWidth: '540px' }}>
                                                    {(() => {
                                                        const breakdown = parseProgressiveTaxBreakdown(item.description);
                                                        if (breakdown && Array.isArray(breakdown)) {
                                                            return (
                                                                <table className="tax-bracket-table mb-0 align-middle">
                                                                    <thead>
                                                                        <tr>
                                                                            <th>Bracket</th>
                                                                            <th className="text-center" style={{ width: '80px' }}>Rate</th>
                                                                            <th className="text-end" style={{ width: '120px' }}>Taxable</th>
                                                                            <th className="text-end" style={{ width: '120px' }}>Tax</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {breakdown.map((bracket, idx) => (
                                                                            <tr key={idx}>
                                                                                <td>
                                                                                    <div className="fw-semibold text-dark" style={{ fontSize: '12.5px' }}>{bracket.bracket_name}</div>
                                                                                    <small className="text-muted" style={{ fontSize: '11px' }}>
                                                                                        {formatCurrency(bracket.min_amount)} - {formatCurrency(bracket.max_amount)}
                                                                                    </small>
                                                                                </td>
                                                                                <td className="text-center fw-semibold text-dark" style={{ fontSize: '12.5px' }}>
                                                                                    {(parseFloat(bracket.tax_rate)).toFixed(1)}%
                                                                                </td>
                                                                                <td className="text-end tabular-num fw-medium text-dark-emphasis">
                                                                                    {formatCurrency(bracket.taxable_amount)}
                                                                                </td>
                                                                                <td className="text-end tabular-num">
                                                                                    <span className={parseFloat(bracket.tax_amount) > 0 ? 'text-danger fw-semibold' : 'text-muted'}>
                                                                                        {formatCurrency(bracket.tax_amount)}
                                                                                    </span>
                                                                                </td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                    <tfoot style={{ backgroundColor: '#f8fafc' }}>
                                                                        <tr className="fw-bold" style={{ borderTop: '2px solid #e2e8f0' }}>
                                                                            <td colSpan="3" className="text-dark p-3" style={{ fontSize: '12.5px' }}>Total Tax:</td>
                                                                            <td className="text-end text-danger tabular-num p-3" style={{ fontSize: '13.5px' }}>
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
                                        <td>
                                            {item.formula ? (
                                                <code className="formula-code">
                                                    {item.formula}
                                                </code>
                                            ) : (
                                                <span className="text-muted">—</span>
                                            )}
                                        </td>

                                        {/* 4. Amount */}
                                        <td className="text-end">
                                            <span className={`amount-text ${isDeduction ? 'text-danger' : 'text-success'}`}>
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
                <div className="text-center py-5 bg-white border border-light-subtle rounded-3 shadow-sm">
                    <IconifyIcon icon="solar:file-broken" className="fs-48 text-muted mb-3" />
                    <h6 className="text-dark fw-semibold">No Line Items Found</h6>
                    <p className="text-muted mb-0 fs-13">This employee has no detailed line items for this payroll period.</p>
                </div>
            )}
        </AppModal>
    );
};

export default LineItemsModal;
