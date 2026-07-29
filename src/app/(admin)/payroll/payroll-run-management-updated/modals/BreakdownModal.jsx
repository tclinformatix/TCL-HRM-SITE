'use client';

import React, { useState, useMemo, useEffect } from 'react';
import AppModal from '@/components/ui/AppModal';
import TableView from '@/components/table/TableView';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { useBreakdownTableConfig } from '../hooks/useBreakdownTableConfig';

// Detail table inside the breakdown modal utilizing TableView and useBreakdownTableConfig
const BreakdownDetailTable = ({ employees, isDeduction, componentTotal }) => {
    const { columns } = useBreakdownTableConfig(isDeduction, componentTotal);
    return (
        <TableView
            data={employees}
            columns={columns}
            showSerial={true}
            striped={true}
            bordered={true}
        />
    );
};

// Breakdown modal displaying total sums for allowances and deductions with collapsible employee details
export const BreakdownModal = ({ show, onHide, records, dynamicKeys }) => {
    const [expandedKey, setExpandedKey] = useState(null);

    const summary = useMemo(() => {
        const data = [];
        
        const addCategory = (title, keys, recordField) => {
            keys.forEach(k => {
                const employees = [];
                let sum = 0;
                records.forEach(r => {
                    const val = parseFloat(r[recordField]?.[k]) || 0;
                    if (val > 0) {
                        sum += val;
                        employees.push({
                            id: r.employee_id_display || r.employee || '—',
                            name: r.employee_name || '—',
                            amount: val
                        });
                    }
                });
                if (sum > 0) {
                    data.push({
                        key: `${title}-${k}`,
                        label: `${title}: ${k}`,
                        category: title,
                        name: k,
                        total: sum,
                        employees: employees.sort((a, b) => b.amount - a.amount)
                    });
                }
            });
        };

        addCategory('Allowance', dynamicKeys.allowances, 'allowances');
        addCategory('Overtime', dynamicKeys.overtime, 'overtime');
        addCategory('Bonus', dynamicKeys.bonuses, 'bonuses');
        addCategory('Att. Deduction', dynamicKeys.attendanceDeductions, 'attendance_deductions');
        addCategory('Loan Deduction', dynamicKeys.loanDeductions, 'loan_deductions');
        addCategory('Advance Deduction', dynamicKeys.advanceDeductions, 'advance_deductions');
        addCategory('Tax Deduction', dynamicKeys.taxDeductions, 'tax_deductions');
        addCategory('Outstanding Deduction', dynamicKeys.outstandingDeductions, 'outstanding_deductions_for_current_month');

        return data;
    }, [records, dynamicKeys]);

    const overallStats = useMemo(() => {
        let totalCredits = 0;
        let totalDeductions = 0;
        let creditCount = 0;
        let deductionCount = 0;

        summary.forEach(item => {
            const isDeduction = item.category.toLowerCase().includes('deduction');
            if (isDeduction) {
                totalDeductions += item.total;
                deductionCount++;
            } else {
                totalCredits += item.total;
                creditCount++;
            }
        });

        return {
            totalCredits,
            totalDeductions,
            netImpact: totalCredits - totalDeductions,
            creditCount,
            deductionCount
        };
    }, [summary]);

    // Set the first item as expanded by default on show
    useEffect(() => {
        if (show && summary.length > 0) {
            setExpandedKey(summary[0].key);
        } else if (!show) {
            setExpandedKey(null);
        }
    }, [show, summary]);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Payroll Component Breakdown"
            showFooter={true}
            showSubmit={false}
            cancelLabel="Close"
            size="lg"
        >
            <style dangerouslySetInnerHTML={{ __html: `
                .breakdown-row {
                    cursor: pointer;
                    transition: background-color 0.15s ease;
                }
                .breakdown-row:hover {
                    background-color: #f8fafc !important;
                }
                @media (min-width: 768px) {
                    .border-end-md {
                        border-right: 1px solid #e2e8f0 !important;
                    }
                }
                .text-monospace, .font-monospace {
                    font-family: SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace !important;
                    letter-spacing: -0.02em;
                }
            `}} />
            <div className="d-flex flex-column gap-3">
                {/* Overall Summary Dashboard */}
                {summary.length > 0 && (
                    <div className="bg-light bg-opacity-50 p-4 rounded-3 border border-light-subtle">
                        <div className="row text-center text-md-start align-items-center g-3">
                            <div className="col-md-4 border-end-md px-md-4">
                                <span className="text-muted fs-11 text-uppercase fw-bold d-block select-none mb-2" style={{ letterSpacing: '0.05em' }}>Total Allowances</span>
                                <div className="d-flex align-items-baseline justify-content-center justify-content-md-start gap-1">
                                    <span className="text-success fw-semibold fs-16 text-monospace">+৳</span>
                                    <span className="text-success fw-bold fs-21 text-monospace">
                                        {parseFloat(overallStats.totalCredits).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <small className="text-muted d-block fs-10 mt-1.5 select-none">({overallStats.creditCount} active components)</small>
                            </div>
                            <div className="col-md-4 border-end-md px-md-4">
                                <span className="text-muted fs-11 text-uppercase fw-bold d-block select-none mb-2" style={{ letterSpacing: '0.05em' }}>Total Deductions</span>
                                <div className="d-flex align-items-baseline justify-content-center justify-content-md-start gap-1">
                                    <span className="text-danger fw-semibold fs-16 text-monospace">-৳</span>
                                    <span className="text-danger fw-bold fs-21 text-monospace">
                                        {parseFloat(overallStats.totalDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <small className="text-muted d-block fs-10 mt-1.5 select-none">({overallStats.deductionCount} active components)</small>
                            </div>
                            <div className="col-md-4 px-md-4">
                                <span className="text-muted fs-11 text-uppercase fw-bold d-block select-none mb-2" style={{ letterSpacing: '0.05em' }}>Net Component Impact</span>
                                <div className="d-flex align-items-baseline justify-content-center justify-content-md-start gap-1">
                                    <span className={`${overallStats.netImpact >= 0 ? 'text-success' : 'text-danger'} fw-semibold fs-16 text-monospace`}>
                                        {overallStats.netImpact >= 0 ? '+' : '-'}৳
                                    </span>
                                    <span className={`${overallStats.netImpact >= 0 ? 'text-success' : 'text-danger'} fw-bold fs-21 text-monospace`}>
                                        {parseFloat(Math.abs(overallStats.netImpact)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <small className="text-muted d-block fs-10 mt-1.5 select-none">Adjusted net wages impact</small>
                            </div>
                        </div>
                    </div>
                )}

                {summary.length > 0 ? (
                    summary.map((item, idx) => {
                        const isExpanded = expandedKey === item.key;
                        const isDeduction = item.category.toLowerCase().includes('deduction');
                        
                        // Professional neutral colors: primary (blue) for credit components, secondary (slate) for deductions
                        const badgeBg = isDeduction ? 'rgba(108, 117, 125, 0.08)' : 'rgba(13, 110, 253, 0.08)';
                        const badgeText = isDeduction ? '#6c757d' : '#0d6efd';
                        const badgeBorder = isDeduction ? 'rgba(108, 117, 125, 0.15)' : 'rgba(13, 110, 253, 0.15)';
                        
                        const sharePercentage = isDeduction
                            ? (overallStats.totalDeductions > 0 ? ((item.total / overallStats.totalDeductions) * 100) : 0)
                            : (overallStats.totalCredits > 0 ? ((item.total / overallStats.totalCredits) * 100) : 0);

                        return (
                            <div 
                                key={item.key} 
                                className="border rounded-3 bg-white"
                                style={{ transition: 'all 0.2s ease', boxShadow: isExpanded ? '0 4px 12px rgba(0, 0, 0, 0.02)' : 'none' }}
                            >
                                {/* Header Row */}
                                <div 
                                    className="d-flex align-items-center justify-content-between p-3 breakdown-row select-none"
                                    onClick={() => setExpandedKey(isExpanded ? null : item.key)}
                                    style={{ borderBottom: isExpanded ? '1px solid #f1f5f9' : 'none' }}
                                >
                                    <div className="d-flex align-items-center gap-3">
                                        {/* Category Badge */}
                                        <span 
                                            className="badge px-2 py-1 fs-11 fw-semibold"
                                            style={{ 
                                                backgroundColor: badgeBg, 
                                                color: badgeText, 
                                                border: `1px solid ${badgeBorder}`,
                                                borderRadius: '4px' 
                                            }}
                                        >
                                            {item.category}
                                        </span>
                                        {/* Component Name */}
                                        <span className="fw-semibold text-dark fs-13">
                                            {item.name}
                                        </span>
                                        {/* Employee Count Pill */}
                                        <span className="text-muted fs-11">
                                            ({item.employees.length} {item.employees.length === 1 ? 'employee' : 'employees'})
                                        </span>
                                    </div>
                                    
                                    <div className="d-flex align-items-center gap-3">
                                        {/* Progress Bar (Share of Credit/Deduction) */}
                                        <div className="d-none d-md-flex align-items-center gap-2" style={{ width: '140px' }}>
                                            <div className="progress w-100" style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px' }}>
                                                <div 
                                                    className="progress-bar"
                                                    style={{ 
                                                        width: `${sharePercentage}%`,
                                                        backgroundColor: isDeduction ? '#f43f5e' : '#10b981',
                                                        borderRadius: '3px'
                                                    }}
                                                />
                                            </div>
                                            <span className="text-muted fs-10 fw-medium text-monospace" style={{ minWidth: '35px', textAlign: 'right' }}>
                                                {sharePercentage.toFixed(0)}%
                                            </span>
                                        </div>

                                        {/* Total Amount */}
                                        <span className="fw-bold text-monospace fs-14 text-dark-emphasis">
                                            {isDeduction ? '-' : '+'}{formatCurrency(item.total)}
                                        </span>
                                        <IconifyIcon 
                                            icon={isExpanded ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} 
                                            className="text-muted fs-16" 
                                        />
                                    </div>
                                </div>

                                {/* Expanded Child Section */}
                                {isExpanded && (() => {
                                    const count = item.employees.length;
                                    const totalEmployees = records.length;
                                    const percentageOfTotal = totalEmployees > 0 ? ((count / totalEmployees) * 100).toFixed(1) : 0;
                                    const amounts = item.employees.map(emp => emp.amount);
                                    const avg = count > 0 ? item.total / count : 0;
                                    const max = count > 0 ? Math.max(...amounts) : 0;
                                    const min = count > 0 ? Math.min(...amounts) : 0;

                                    return (
                                        <div className="bg-light bg-opacity-25 p-3">
                                            {/* Key Metrics Strip */}
                                            <div className="bg-white border border-light-subtle rounded-3 p-3 mb-3 shadow-sm select-none">
                                                <div className="row text-center text-sm-start g-2">
                                                    <div className="col-sm-3 border-end">
                                                        <span className="text-muted fs-10 text-uppercase fw-bold d-block mb-1" style={{ letterSpacing: '0.02em' }}>Total Sum</span>
                                                        <div className="d-flex align-items-baseline justify-content-center justify-content-sm-start gap-0.5">
                                                            <span className={`${isDeduction ? 'text-danger' : 'text-success'} fw-medium fs-11 text-monospace`}>{isDeduction ? '-' : '+'}৳</span>
                                                            <span className={`${isDeduction ? 'text-danger' : 'text-success'} fw-bold fs-14 text-monospace`}>
                                                                {parseFloat(item.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="col-sm-3 border-end">
                                                        <span className="text-muted fs-10 text-uppercase fw-bold d-block mb-1" style={{ letterSpacing: '0.02em' }}>Average</span>
                                                        <div className="d-flex align-items-baseline justify-content-center justify-content-sm-start gap-0.5">
                                                            <span className="text-dark-emphasis fw-medium fs-11 text-monospace">৳</span>
                                                            <span className="text-dark fw-bold fs-14 text-monospace">
                                                                {parseFloat(avg).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="col-sm-3 border-end">
                                                        <span className="text-muted fs-10 text-uppercase fw-bold d-block mb-1" style={{ letterSpacing: '0.02em' }}>Min / Max Range</span>
                                                        <div className="d-flex align-items-baseline justify-content-center justify-content-sm-start gap-0.5">
                                                            <span className="text-dark-emphasis fw-medium fs-11 text-monospace">৳</span>
                                                            <span className="text-dark fw-bold fs-13 text-monospace">
                                                                {parseFloat(min).toLocaleString(undefined, { minimumFractionDigits: 2 })} - {parseFloat(max).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="col-sm-3">
                                                        <span className="text-muted fs-10 text-uppercase fw-bold d-block mb-1" style={{ letterSpacing: '0.02em' }}>Participation</span>
                                                        <span className="fw-bold text-primary fs-14 text-monospace d-block">
                                                            {count} <span className="text-muted fs-11 fw-normal">/ {totalEmployees}</span> ({percentageOfTotal}%)
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="text-muted fw-semibold mb-2 fs-10 select-none" style={{ letterSpacing: '0.05em' }}>
                                                CONTRIBUTING EMPLOYEES
                                            </div>
                                            <div className="overflow-auto border rounded bg-white" style={{ maxHeight: '280px' }}>
                                                <BreakdownDetailTable 
                                                    employees={item.employees}
                                                    isDeduction={isDeduction}
                                                    componentTotal={item.total}
                                                />
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        );
                    })
                ) : (
                    <div className="text-center text-muted py-4 border rounded-3 bg-white">
                        No component breakdown available.
                    </div>
                )}
            </div>
        </AppModal>
    );
};
