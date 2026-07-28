'use client';

import React, { useState } from 'react';
import { Card, CardBody } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const PendingChangesPanel = ({ pendingChanges = [], onRevert }) => {
    const [isOpen, setIsOpen] = useState(true);

    if (pendingChanges.length === 0) return null;

    return (
        <Card className="border border-warning-subtle bg-warning bg-opacity-10 mb-4 shadow-sm animate__animated animate__fadeIn">
            <CardBody className="py-3 px-4">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-3">
                        <div className="d-flex align-items-center justify-content-center bg-warning bg-opacity-25 rounded-circle" style={{ width: '32px', height: '32px' }}>
                            <IconifyIcon icon="solar:info-circle-bold-duotone" className="text-warning-emphasis fs-18" />
                        </div>
                        <div>
                            <h6 className="fs-14 fw-bold text-dark mb-0.5" style={{ letterSpacing: '-0.01em' }}>
                                Spreadsheet Has Unsaved Modifications
                            </h6>
                            <span className="text-muted fs-11">
                                You have changed {pendingChanges.length} value{pendingChanges.length === 1 ? '' : 's'}. Review changes before saving.
                            </span>
                        </div>
                    </div>
                    <button 
                        type="button" 
                        className="btn btn-sm btn-link p-0 fs-12 text-dark fw-semibold text-decoration-none d-flex align-items-center gap-1 hover-text-warning"
                        onClick={() => setIsOpen(!isOpen)}
                    >
                        <IconifyIcon icon={isOpen ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} className="fs-14 text-muted" />
                        {isOpen ? 'Hide Modifications' : 'Review Modifications'}
                    </button>
                </div>

                {isOpen && (
                    <div className="mt-3 pt-3 border-top border-warning-subtle border-opacity-50">
                        <div className="changes-scroll-area custom-scrollable-container" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                            <table className="table table-sm table-hover table-borderless mb-0 fs-12 align-middle">
                                <thead>
                                    <tr className="text-muted fw-bold border-bottom pb-2" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                        <th className="py-2 px-0 text-secondary">Employee Details</th>
                                        <th className="py-2 text-secondary">Metric Modified</th>
                                        <th className="py-2 text-center text-secondary">Value Transition</th>
                                        <th className="py-2 px-0 text-end text-secondary">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendingChanges.map((chg, i) => (
                                        <tr key={i} className="align-middle border-bottom border-light border-opacity-40">
                                            <td className="py-2.5 px-0">
                                                <div className="d-flex flex-column">
                                                    <span className="fw-bold text-dark fs-13">{chg.employeeName}</span>
                                                    <span className="text-muted font-monospace fs-10 mt-0.5">{chg.employeeIdDisplay}</span>
                                                </div>
                                            </td>
                                            <td className="py-2.5">
                                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2.5 py-1 fs-11 fw-semibold">
                                                    {chg.fieldName}
                                                </span>
                                            </td>
                                            <td className="py-2.5 text-center">
                                                <div className="d-flex align-items-center justify-content-center gap-2">
                                                    <span className="badge bg-light text-muted border px-2.5 py-1 font-monospace fs-11 fw-medium">
                                                        {chg.oldVal}
                                                    </span>
                                                    <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-14" />
                                                    <span className="badge bg-success-subtle text-success border border-success-subtle px-2.5 py-1 font-monospace fs-11 fw-bold">
                                                        {chg.newVal}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-0 text-end">
                                                <button 
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger px-3 py-1 fs-11 fw-bold d-inline-flex align-items-center gap-1 shadow-sm transition-all"
                                                    onClick={() => onRevert(chg.recordId, chg.field, chg.subkey)}
                                                    style={{ borderRadius: '6px' }}
                                                >
                                                    <IconifyIcon icon="solar:refresh-broken" className="fs-12" />
                                                    Revert
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </CardBody>
        </Card>
    );
};

export default PendingChangesPanel;
