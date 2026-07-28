'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const OutstandingItemsModal = ({
    show,
    onHide,
    employeeName,
    outstandingItems,
    formatCurrency
}) => {
    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <span className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:clipboard-list-broken" />
                    <span>Outstanding Items - {employeeName}</span>
                </span>
            }
            size="lg"
            centered={true}
            showFooter={true}
            showSubmit={false}
            cancelLabel="Close"
        >
            {outstandingItems && outstandingItems.length > 0 ? (
                <div className="table-responsive" style={{ borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <table className="table table-hover mb-0 align-middle">
                        <thead className="table-light">
                            <tr>
                                <th style={{ padding: '10px 14px' }}>Employee</th>
                                <th style={{ padding: '10px 14px' }}>Location</th>
                                <th style={{ padding: '10px 14px' }}>Payroll Period</th>
                                <th style={{ padding: '10px 14px', textAlign: 'right' }}>Total Outstanding</th>
                                <th style={{ padding: '10px 14px' }}>Outstanding Items</th>
                            </tr>
                        </thead>
                        <tbody>
                            {outstandingItems.map((item, index) => (
                                <tr key={index}>
                                    <td style={{ padding: '10px 14px' }} className="fw-semibold text-dark">{item.employee_name}</td>
                                    <td style={{ padding: '10px 14px' }}>{item.employee_working_location}</td>
                                    <td style={{ padding: '10px 14px' }} className="font-monospace">{item.payroll_run}</td>
                                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                                        <span className="fw-bold text-danger font-monospace">
                                            {formatCurrency(item.total_outstanding)}
                                        </span>
                                    </td>
                                    <td style={{ padding: '10px 14px' }}>
                                        {item.outstanding && typeof item.outstanding === 'object' ? (
                                            <div className="d-flex flex-column gap-1">
                                                {Object.entries(item.outstanding).map(([key, value]) => (
                                                    <div key={key} className="fs-11 text-muted">
                                                        <strong className="text-secondary">{key}:</strong> <span className="font-monospace">{formatCurrency(value)}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <span className="text-muted small">No details available</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="text-center py-4">
                    <IconifyIcon icon="solar:clipboard-broken" className="fs-48 text-muted mb-3" />
                    <h6 className="text-muted">No Outstanding Items</h6>
                    <p className="text-muted mb-0">This employee has no outstanding deductions.</p>
                </div>
            )}
        </AppModal>
    );
};

export default OutstandingItemsModal;
