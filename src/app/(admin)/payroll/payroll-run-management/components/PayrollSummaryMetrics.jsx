'use client';

import React from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const PayrollSummaryMetrics = ({
    summaryTotals,
    formatCurrency,
    onViewBreakdown,
    isCalculating,
    isSyncing = false,
    hasChanges = false
}) => {
    if (!summaryTotals) return null;

    return (
        <div className="mt-4 p-3 border rounded shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3 animate__animated animate__fadeInUp" style={{ backgroundColor: 'var(--bs-card-bg)' }}>
            <style dangerouslySetInnerHTML={{
                __html: `
                .btn-view-breakdown {
                    background-color: #f5f3ff !important;
                    border: 1px solid #ddd6fe !important;
                    color: #7c3aed !important;
                    font-weight: 600 !important;
                    font-size: 12.5px !important;
                    padding: 8px 16px !important;
                    border-radius: 8px !important;
                    display: inline-flex !important;
                    align-items: center !important;
                    gap: 8px !important;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
                    box-shadow: 0 1px 2px rgba(124, 58, 237, 0.05) !important;
                    cursor: pointer !important;
                    line-height: 1.5 !important;
                }
                .btn-view-breakdown:hover:not(:disabled) {
                    background-color: #ede9fe !important;
                    border-color: #c084fc !important;
                    color: #6d28d9 !important;
                    transform: translateY(-1px) !important;
                    box-shadow: 0 4px 6px -1px rgba(124, 58, 237, 0.1), 0 2px 4px -2px rgba(124, 58, 237, 0.1) !important;
                }
                .btn-view-breakdown:active:not(:disabled) {
                    transform: translateY(0px) !important;
                    background-color: #ddd6fe !important;
                }
                .btn-view-breakdown:disabled {
                    background-color: #f1f5f9 !important;
                    border-color: #e2e8f0 !important;
                    color: #94a3b8 !important;
                    cursor: not-allowed !important;
                    box-shadow: none !important;
                }
                [data-bs-theme='dark'] .btn-view-breakdown {
                    background-color: rgba(124, 58, 237, 0.15) !important;
                    border-color: rgba(124, 58, 237, 0.3) !important;
                    color: #a78bfa !important;
                }
                [data-bs-theme='dark'] .btn-view-breakdown:hover:not(:disabled) {
                    background-color: rgba(124, 58, 237, 0.25) !important;
                    border-color: #a78bfa !important;
                    color: #c084fc !important;
                }

                /* Metric Cards Styling */
                .metric-card {
                    min-width: 180px;
                    border-left-width: 3px !important;
                    background-color: rgba(0, 0, 0, 0.02) !important;
                    transition: all 0.2s ease;
                }
                .metric-icon-wrapper {
                    width: 36px;
                    height: 36px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 50%;
                }
                
                /* Light Theme Colors */
                .metric-gross-salary {
                    border-left-color: #7b1fa2 !important;
                }
                .metric-gross-salary .metric-icon-wrapper {
                    background-color: rgba(123, 31, 162, 0.08);
                    color: #7b1fa2;
                }
                .metric-gross-salary .metric-value {
                    color: #7b1fa2;
                }
                
                .metric-gross-pay {
                    border-left-color: #3f51b5 !important;
                }
                .metric-gross-pay .metric-icon-wrapper {
                    background-color: rgba(63, 81, 181, 0.08);
                    color: #3f51b5;
                }
                .metric-gross-pay .metric-value {
                    color: #3f51b5;
                }
                
                .metric-total-income {
                    border-left-color: #00838f !important;
                }
                .metric-total-income .metric-icon-wrapper {
                    background-color: rgba(0, 131, 143, 0.08);
                    color: #00838f;
                }
                .metric-total-income .metric-value {
                    color: #00838f;
                }
                
                .metric-total-deduction {
                    border-left-color: #c2185b !important;
                }
                .metric-total-deduction .metric-icon-wrapper {
                    background-color: rgba(194, 24, 91, 0.08);
                    color: #c2185b;
                }
                .metric-total-deduction .metric-value {
                    color: #c2185b;
                }
                
                .metric-net-wages {
                    border-left-color: #2e7d32 !important;
                }
                .metric-net-wages .metric-icon-wrapper {
                    background-color: rgba(46, 125, 50, 0.08);
                    color: #2e7d32;
                }
                .metric-net-wages .metric-value {
                    color: #2e7d32;
                }
                
                /* Dark Theme Overrides */
                html[data-bs-theme='dark'] .metric-card {
                    background-color: rgba(255, 255, 255, 0.03) !important;
                    border-color: #334155 !important;
                }
                html[data-bs-theme='dark'] .metric-card .text-muted {
                    color: #cbd5e1 !important;
                }
                
                html[data-bs-theme='dark'] .metric-gross-salary {
                    border-left-color: #c084fc !important;
                }
                html[data-bs-theme='dark'] .metric-gross-salary .metric-icon-wrapper {
                    background-color: rgba(192, 132, 252, 0.15);
                    color: #c084fc;
                }
                html[data-bs-theme='dark'] .metric-gross-salary .metric-value {
                    color: #c084fc;
                }
                
                html[data-bs-theme='dark'] .metric-gross-pay {
                    border-left-color: #818cf8 !important;
                }
                html[data-bs-theme='dark'] .metric-gross-pay .metric-icon-wrapper {
                    background-color: rgba(129, 140, 248, 0.15);
                    color: #818cf8;
                }
                html[data-bs-theme='dark'] .metric-gross-pay .metric-value {
                    color: #818cf8;
                }
                
                html[data-bs-theme='dark'] .metric-total-income {
                    border-left-color: #22d3ee !important;
                }
                html[data-bs-theme='dark'] .metric-total-income .metric-icon-wrapper {
                    background-color: rgba(34, 211, 238, 0.15);
                    color: #22d3ee;
                }
                html[data-bs-theme='dark'] .metric-total-income .metric-value {
                    color: #22d3ee;
                }
                
                html[data-bs-theme='dark'] .metric-total-deduction {
                    border-left-color: #f43f5e !important;
                }
                html[data-bs-theme='dark'] .metric-total-deduction .metric-icon-wrapper {
                    background-color: rgba(244, 63, 94, 0.15);
                    color: #f43f5e;
                }
                html[data-bs-theme='dark'] .metric-total-deduction .metric-value {
                    color: #f43f5e;
                }
                
                html[data-bs-theme='dark'] .metric-net-wages {
                    border-left-color: #4ade80 !important;
                }
                html[data-bs-theme='dark'] .metric-net-wages .metric-icon-wrapper {
                    background-color: rgba(74, 222, 128, 0.15);
                    color: #4ade80;
                }
                html[data-bs-theme='dark'] .metric-net-wages .metric-value {
                    color: #4ade80;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
                .animate-spin {
                    animation: spin 1.5s linear infinite;
                    display: inline-block;
                }
                .syncing-value {
                    opacity: 0.55 !important;
                    transition: opacity 0.2s ease-in-out;
                }
                .draft-value {
                    opacity: 0.85 !important;
                    transition: opacity 0.2s ease-in-out;
                }
            `
            }} />
            
            <div className="d-flex align-items-stretch gap-3 flex-wrap">
                {/* Metric 1 */}
                <div className="p-2 px-3 rounded border d-flex align-items-center gap-3 metric-card metric-gross-salary">
                    <div className="metric-icon-wrapper">
                        <IconifyIcon icon="solar:wallet-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Monthly Salary</div>
                        <div className={`fs-14 fw-bold font-monospace mt-1 metric-value ${isSyncing ? 'syncing-value' : (hasChanges ? 'draft-value' : '')}`}>
                            {formatCurrency(summaryTotals.totalBaseSalary)}
                            {isSyncing && (
                                <IconifyIcon icon="solar:refresh-broken" className="ms-1 text-primary animate-spin" style={{ width: '12px', height: '12px', verticalAlign: 'middle' }} />
                            )}
                        </div>
                    </div>
                </div>

                {/* Metric 2 */}
                <div className="p-2 px-3 rounded border d-flex align-items-center gap-3 metric-card metric-gross-pay">
                    <div className="metric-icon-wrapper">
                        <IconifyIcon icon="solar:card-2-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Monthly Salary + Benefits</div>
                        <div className={`fs-14 fw-bold font-monospace mt-1 metric-value ${isSyncing ? 'syncing-value' : (hasChanges ? 'draft-value' : '')}`}>
                            {formatCurrency(summaryTotals.totalGrossPay)}
                            {isSyncing && (
                                <IconifyIcon icon="solar:refresh-broken" className="ms-1 text-primary animate-spin" style={{ width: '12px', height: '12px', verticalAlign: 'middle' }} />
                            )}
                        </div>
                    </div>
                </div>

                {/* Metric 3 */}
                <div className="p-2 px-3 rounded border d-flex align-items-center gap-3 metric-card metric-total-income">
                    <div className="metric-icon-wrapper">
                        <IconifyIcon icon="solar:round-transfer-horizontal-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Gross Salary</div>
                        <div className={`fs-14 fw-bold font-monospace mt-1 metric-value ${isSyncing ? 'syncing-value' : (hasChanges ? 'draft-value' : '')}`}>
                            {formatCurrency(summaryTotals.totalIncome)}
                            {isSyncing && (
                                <IconifyIcon icon="solar:refresh-broken" className="ms-1 text-primary animate-spin" style={{ width: '12px', height: '12px', verticalAlign: 'middle' }} />
                            )}
                        </div>
                    </div>
                </div>

                {/* Metric 4 */}
                <div className="p-2 px-3 rounded border d-flex align-items-center gap-3 metric-card metric-total-deduction">
                    <div className="metric-icon-wrapper">
                        <IconifyIcon icon="solar:minus-square-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Deduction</div>
                        {/* The deductions taken after Total Income, which is the tile to the
                            left. `totalDeductions` is gross-based and counts the attendance
                            deductions Total Income has already netted off, so this row read
                            20,000 → 150,000 → 0 on a salary with 130,000 of unrecorded days. */}
                        <div className={`fs-14 fw-bold font-monospace mt-1 metric-value ${isSyncing ? 'syncing-value' : (hasChanges ? 'draft-value' : '')}`}>
                            {formatCurrency(summaryTotals.totalAfterIncome)}
                            {isSyncing && (
                                <IconifyIcon icon="solar:refresh-broken" className="ms-1 text-primary animate-spin" style={{ width: '12px', height: '12px', verticalAlign: 'middle' }} />
                            )}
                        </div>
                    </div>
                </div>

                {/* Metric 5 */}
                <div className="p-2 px-3 rounded border d-flex align-items-center gap-3 metric-card metric-net-wages">
                    <div className="metric-icon-wrapper">
                        <IconifyIcon icon="solar:dollar-minimalistic-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Net Payable</div>
                        <div className={`fs-14 fw-bold font-monospace mt-1 metric-value ${isSyncing ? 'syncing-value' : (hasChanges ? 'draft-value' : '')}`}>
                            {formatCurrency(summaryTotals.totalNetWages)}
                            {isSyncing && (
                                <IconifyIcon icon="solar:refresh-broken" className="ms-1 text-primary animate-spin" style={{ width: '12px', height: '12px', verticalAlign: 'middle' }} />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-2 mt-md-0">
                <button
                    className="btn-view-breakdown"
                    onClick={onViewBreakdown}
                    disabled={isCalculating}
                >
                    <IconifyIcon icon="solar:eye-broken" width="18" height="18" />
                    <span>View Breakdown</span>
                </button>
            </div>
        </div>
    );
};

export default PayrollSummaryMetrics;
