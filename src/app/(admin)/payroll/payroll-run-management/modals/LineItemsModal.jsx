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
    if (upper.includes('LOAN')) {
        const cleanText = type.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        return { text: cleanText, className: 'badge-deduction' };
    }
    if (upper.includes('ADVANCE')) {
        const cleanText = type.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        return { text: cleanText, className: 'badge-deduction' };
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
            <style dangerouslySetInnerHTML={{
                __html: `
                :root {
                    --lim-th-bg: #ffffff;
                    --lim-th-color: #334155;
                    --lim-border: #f1f5f9;
                    --lim-border-dark: #e2e8f0;
                    --lim-td-color: #334155;
                    --lim-hover-bg: #f8fafc;
                    --lim-formula-bg: #fffbeb;
                    --lim-formula-color: #b45309;
                    --lim-formula-border: #fde68a;
                    --lim-title-color: #0f172a;
                    --lim-exp-color: #475569;
                    --lim-badge-other-bg: #f1f5f9;
                    --lim-badge-other-color: #475569;
                    --lim-badge-other-border: #e2e8f0;
                    
                    --lim-badge-deduction-bg: #fff1f2;
                    --lim-badge-deduction-color: #e11d48;
                    --lim-badge-deduction-border: #ffe4e6;
                    
                    --lim-badge-bonus-bg: #f0fdf4;
                    --lim-badge-bonus-color: #16a34a;
                    --lim-badge-bonus-border: #dcfce7;
                    
                    --lim-badge-exemption-bg: #f0f9ff;
                    --lim-badge-exemption-color: #0284c7;
                    --lim-badge-exemption-border: #e0f2fe;
                    
                    --lim-badge-tax-bg: #fffbeb;
                    --lim-badge-tax-color: #d97706;
                    --lim-badge-tax-border: #fef3c7;
                }
                
                [data-bs-theme="dark"] {
                    --lim-th-bg: var(--bs-card-bg);
                    --lim-th-color: #cbd5e1;
                    --lim-border: #2b303b;
                    --lim-border-dark: #3a3f50;
                    --lim-td-color: #cbd5e1;
                    --lim-hover-bg: #252a36;
                    --lim-formula-bg: #2d2613;
                    --lim-formula-color: #f59e0b;
                    --lim-formula-border: #453510;
                    --lim-title-color: #f8fafc;
                    --lim-exp-color: #94a3b8;
                    --lim-badge-other-bg: #2b303b;
                    --lim-badge-other-color: #cbd5e1;
                    --lim-badge-other-border: #3a3f50;
                    
                    --lim-badge-deduction-bg: rgba(225, 29, 72, 0.15);
                    --lim-badge-deduction-color: #f43f5e;
                    --lim-badge-deduction-border: rgba(225, 29, 72, 0.25);
                    
                    --lim-badge-bonus-bg: rgba(22, 163, 74, 0.15);
                    --lim-badge-bonus-color: #4ade80;
                    --lim-badge-bonus-border: rgba(22, 163, 74, 0.25);
                    
                    --lim-badge-exemption-bg: rgba(2, 132, 199, 0.15);
                    --lim-badge-exemption-color: #38bdf8;
                    --lim-badge-exemption-border: rgba(2, 132, 199, 0.25);
                    
                    --lim-badge-tax-bg: rgba(217, 119, 6, 0.15);
                    --lim-badge-tax-color: #fbbf24;
                    --lim-badge-tax-border: rgba(217, 119, 6, 0.25);
                }

                .line-items-table {
                    border-collapse: separate;
                    border-spacing: 0;
                    width: 100%;
                }
                .line-items-table th {
                    background-color: var(--lim-th-bg) !important;
                    border-bottom: 2px solid var(--lim-border-dark) !important;
                    color: var(--lim-th-color) !important;
                    font-weight: 600 !important;
                    font-size: 11.5px !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.05em !important;
                    padding: 14px 20px !important;
                    position: sticky !important;
                    top: 0 !important;
                    z-index: 2 !important;
                    box-shadow: inset 0 -2px 0 var(--lim-border-dark) !important;
                }
                .line-items-table td {
                    padding: 16px 20px !important;
                    border-bottom: 1px solid var(--lim-border) !important;
                    font-size: 13.5px !important;
                    color: var(--lim-td-color) !important;
                }
                .line-items-table tr {
                    transition: all 0.15s ease !important;
                }
                .line-items-table tr:hover {
                    background-color: var(--lim-hover-bg) !important;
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
                    background-color: var(--lim-formula-bg) !important;
                    color: var(--lim-formula-color) !important;
                    border: 1px solid var(--lim-formula-border) !important;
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
                    border: 1px solid var(--lim-border-dark) !important;
                    border-radius: 8px !important;
                    overflow: hidden !important;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.02) !important;
                    width: 100%;
                }
                .tax-bracket-table th {
                    background-color: var(--lim-th-bg) !important;
                    color: var(--lim-th-color) !important;
                    font-size: 10.5px !important;
                    padding: 10px 14px !important;
                    border-bottom: 1.5px solid var(--lim-border-dark) !important;
                    text-transform: uppercase !important;
                    letter-spacing: 0.03em !important;
                }
                .tax-bracket-table td {
                    padding: 10px 14px !important;
                    font-size: 12.5px !important;
                    border-bottom: 1px solid var(--lim-border) !important;
                    color: var(--lim-td-color) !important;
                }
                .tax-bracket-table .tabular-num {
                    font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, sans-serif !important;
                    font-variant-numeric: tabular-nums !important;
                }
                .badge-deduction {
                    background-color: var(--lim-badge-deduction-bg) !important;
                    color: var(--lim-badge-deduction-color) !important;
                    border: 1px solid var(--lim-badge-deduction-border) !important;
                }
                .badge-bonus {
                    background-color: var(--lim-badge-bonus-bg) !important;
                    color: var(--lim-badge-bonus-color) !important;
                    border: 1px solid var(--lim-badge-bonus-border) !important;
                }
                .badge-exemption {
                    background-color: var(--lim-badge-exemption-bg) !important;
                    color: var(--lim-badge-exemption-color) !important;
                    border: 1px solid var(--lim-badge-exemption-border) !important;
                }
                .badge-tax {
                    background-color: var(--lim-badge-tax-bg) !important;
                    color: var(--lim-badge-tax-color) !important;
                    border: 1px solid var(--lim-badge-tax-border) !important;
                }
                .badge-other {
                    background-color: var(--lim-badge-other-bg) !important;
                    color: var(--lim-badge-other-color) !important;
                    border: 1px solid var(--lim-badge-other-border) !important;
                }
                .item-title {
                    color: var(--lim-title-color) !important;
                    font-weight: 600 !important;
                    font-size: 14px !important;
                }
                .item-explanation {
                    color: var(--lim-exp-color) !important;
                    font-size: 12.5px !important;
                    line-height: 1.5 !important;
                    max-width: 650px;
                }
            `
            }} />

            {lineItems && lineItems.length > 0 ? (
                <div className="table-responsive border border-light-subtle rounded-3 shadow-sm bg-white" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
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
                                const isDeduction = item.line_item_type.toUpperCase().includes('DEDUCTION') || 
                                                    item.line_item_type.toUpperCase().includes('TAX') ||
                                                    item.line_item_type.toUpperCase().includes('LOAN') ||
                                                    item.line_item_type.toUpperCase().includes('ADVANCE');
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
                                                                    <tfoot style={{ backgroundColor: 'var(--lim-th-bg)' }}>
                                                                        <tr className="fw-bold" style={{ borderTop: '2px solid var(--lim-border-dark)' }}>
                                                                            <td colSpan="3" className="p-3" style={{ fontSize: '12.5px', color: 'var(--lim-title-color)' }}>Total Tax:</td>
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
