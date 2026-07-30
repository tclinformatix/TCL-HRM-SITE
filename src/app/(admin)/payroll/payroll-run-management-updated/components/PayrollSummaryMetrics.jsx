'use client';

import React from 'react';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const PayrollSummaryMetrics = ({
    summaryTotals,
    formatCurrency,
    onViewBreakdown,
    isCalculating
}) => {
    if (!summaryTotals) return null;

    return (
        <div className="mt-4 p-3 border rounded shadow-sm d-flex flex-wrap align-items-center justify-content-between gap-3 animate__animated animate__fadeInUp" style={{ backgroundColor: 'var(--bs-card-bg)' }}>
            <style dangerouslySetInnerHTML={{ __html: `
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
            `}} />
            
            <div className="d-flex align-items-stretch gap-3 flex-wrap">
                {/* Metric 1 */}
                <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #7b1fa2' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(123, 31, 162, 0.08)', color: '#7b1fa2' }}>
                        <IconifyIcon icon="solar:wallet-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Gross Salary</div>
                        <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#7b1fa2' }}>
                            {formatCurrency(summaryTotals.totalBaseSalary)}
                        </div>
                    </div>
                </div>

                {/* Metric 2 */}
                <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #3f51b5' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(63, 81, 181, 0.08)', color: '#3f51b5' }}>
                        <IconifyIcon icon="solar:card-2-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Gross Pay</div>
                        <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#3f51b5' }}>
                            {formatCurrency(summaryTotals.totalGrossPay)}
                        </div>
                    </div>
                </div>

                {/* Metric 3 */}
                <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #00bcd4' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(0, 188, 212, 0.08)', color: '#00bcd4' }}>
                        <IconifyIcon icon="solar:round-transfer-horizontal-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Income</div>
                        <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#00bcd4' }}>
                            {formatCurrency(summaryTotals.totalIncome)}
                        </div>
                    </div>
                </div>

                {/* Metric 4 */}
                <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #e91e63' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(233, 30, 99, 0.08)', color: '#e91e63' }}>
                        <IconifyIcon icon="solar:minus-square-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Deduction</div>
                        <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#e91e63' }}>
                            {formatCurrency(summaryTotals.totalDeductions)}
                        </div>
                    </div>
                </div>

                {/* Metric 5 */}
                <div className="p-2 px-3 rounded border bg-light bg-opacity-10 d-flex align-items-center gap-3" style={{ minWidth: '180px', borderLeft: '3px solid #4caf50' }}>
                    <div className="d-flex align-items-center justify-content-center rounded-circle" style={{ width: '36px', height: '36px', backgroundColor: 'rgba(76, 175, 80, 0.08)', color: '#4caf50' }}>
                        <IconifyIcon icon="solar:dollar-minimalistic-broken" width="20" height="20" />
                    </div>
                    <div>
                        <div className="text-muted fs-11 fw-medium mb-0">Total Net Wages</div>
                        <div className="fs-14 fw-bold font-monospace mt-1" style={{ color: '#4caf50' }}>
                            {formatCurrency(summaryTotals.totalNetWages)}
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
