'use client';

import React, { useState, useMemo, useEffect } from 'react';
import AppModal from '@/components/ui/AppModal';
import TableView from '@/components/table/TableView';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';
import { useBreakdownTableConfig } from '../hooks/useBreakdownTableConfig';

// Detail table inside the breakdown modal utilizing TableView and useBreakdownTableConfig
const BreakdownDetailTable = ({ employees, isDeduction }) => {
    const { columns } = useBreakdownTableConfig(isDeduction);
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

    // Reset expanded state when modal visibility changes
    useEffect(() => {
        if (!show) {
            setExpandedKey(null);
        }
    }, [show]);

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
                    transition: background-color 0.2s ease;
                }
                .breakdown-row:hover {
                    background-color: rgba(0, 0, 0, 0.015) !important;
                }
            `}} />
            <div className="d-flex flex-column gap-3">
                {summary.length > 0 ? (
                    summary.map((item, idx) => {
                        const isExpanded = expandedKey === item.key;
                        const isDeduction = item.category.toLowerCase().includes('deduction');
                        
                        // Professional neutral colors: primary (blue) for credit components, secondary (slate) for deductions
                        const badgeBg = isDeduction ? 'rgba(108, 117, 125, 0.08)' : 'rgba(13, 110, 253, 0.08)';
                        const badgeText = isDeduction ? '#6c757d' : '#0d6efd';
                        const badgeBorder = isDeduction ? 'rgba(108, 117, 125, 0.15)' : 'rgba(13, 110, 253, 0.15)';
                        
                        return (
                            <div 
                                key={item.key} 
                                className="border rounded-3 bg-white"
                                style={{ transition: 'all 0.2s ease', boxShadow: isExpanded ? '0 4px 12px rgba(0, 0, 0, 0.03)' : 'none' }}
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
                                        {/* Total Amount */}
                                        <span className="fw-bold font-monospace fs-14 text-dark-emphasis">
                                            {isDeduction ? '-' : '+'}{formatCurrency(item.total)}
                                        </span>
                                        <IconifyIcon 
                                            icon={isExpanded ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} 
                                            className="text-muted fs-16" 
                                        />
                                    </div>
                                </div>

                                {/* Expanded Child Section */}
                                {isExpanded && (
                                    <div className="bg-light bg-opacity-25 p-3">
                                        <div className="text-muted fw-semibold mb-2 fs-10 select-none" style={{ letterSpacing: '0.05em' }}>
                                            CONTRIBUTING EMPLOYEES
                                        </div>
                                        <div className="overflow-auto border rounded bg-white" style={{ maxHeight: '280px' }}>
                                            <BreakdownDetailTable 
                                                employees={item.employees}
                                                isDeduction={isDeduction}
                                            />
                                        </div>
                                    </div>
                                )}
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
