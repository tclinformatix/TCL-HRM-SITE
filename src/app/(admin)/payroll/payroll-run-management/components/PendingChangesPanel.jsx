'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const PendingChangesPanel = ({ show, onHide, pendingChanges = [], onRevert, onRevertAll, onSubmit, saving }) => {
    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Review Pending Changes"
            showFooter={true}
            cancelLabel="Close"
            cancelVariant="outline-secondary"
            submitLabel="Save Changes"
            submitVariant="primary"
            onSubmit={onSubmit ? (e) => {
                e.preventDefault();
                onSubmit();
                onHide();
            } : undefined}
            submitting={saving}
            centered={true}
            size="lg"
        >
            <style dangerouslySetInnerHTML={{
                __html: `
                .chg-badge-old {
                    background-color: rgba(108, 117, 125, 0.08) !important;
                    border: 1px solid rgba(108, 117, 125, 0.2) !important;
                    color: #6c757d !important;
                }
                html[data-bs-theme='dark'] .chg-badge-old {
                    background-color: rgba(148, 163, 184, 0.15) !important;
                    border-color: rgba(148, 163, 184, 0.3) !important;
                    color: #cbd5e1 !important;
                }

                .chg-badge-new {
                    background-color: rgba(25, 135, 84, 0.08) !important;
                    border: 1px solid rgba(25, 135, 84, 0.2) !important;
                    color: #198754 !important;
                }
                html[data-bs-theme='dark'] .chg-badge-new {
                    background-color: rgba(74, 222, 128, 0.15) !important;
                    border-color: rgba(74, 222, 128, 0.3) !important;
                    color: #4ade80 !important;
                }

                .chg-badge-field {
                    background-color: rgba(13, 110, 253, 0.08) !important;
                    border: 1px solid rgba(13, 110, 253, 0.2) !important;
                    color: #0d6efd !important;
                }
                html[data-bs-theme='dark'] .chg-badge-field {
                    background-color: rgba(96, 165, 250, 0.15) !important;
                    border-color: rgba(96, 165, 250, 0.3) !important;
                    color: #60a5fa !important;
                }

                /* Red outline button overrides in dark mode */
                html[data-bs-theme='dark'] .btn-outline-danger {
                    border-color: #ef4444 !important;
                    color: #f87171 !important;
                }
                html[data-bs-theme='dark'] .btn-outline-danger:hover {
                    background-color: rgba(239, 68, 68, 0.15) !important;
                    border-color: #f87171 !important;
                    color: #fca5a5 !important;
                }
            `
            }} />

            <div className="mb-3 px-1 d-flex align-items-center justify-content-between">
                <span className="text-muted fs-12">
                    You have changed {pendingChanges.length} value{pendingChanges.length === 1 ? '' : 's'}. Review changes before saving.
                </span>
                <button 
                    type="button" 
                    className="btn btn-sm btn-outline-danger px-2.5 py-1 fs-11 fw-bold d-inline-flex align-items-center gap-1 shadow-sm transition-all"
                    onClick={() => {
                        onRevertAll();
                        onHide();
                    }}
                    style={{ borderRadius: '6px' }}
                >
                    <IconifyIcon icon="solar:refresh-broken" className="fs-12" />
                    Revert All
                </button>
            </div>

            <div className="changes-scroll-area custom-scrollable-container" style={{ maxHeight: '400px', overflowY: 'auto' }}>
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
                                        <span className="fw-bold text-body fs-13">{chg.employeeName}</span>
                                        <span className="text-muted font-monospace fs-10 mt-0.5">{chg.employeeIdDisplay}</span>
                                    </div>
                                </td>
                                <td className="py-2.5">
                                    <span className="badge chg-badge-field px-2.5 py-1 fs-11 fw-semibold">
                                        {chg.fieldName}
                                    </span>
                                </td>
                                <td className="py-2.5 text-center">
                                    <div className="d-flex align-items-center justify-content-center gap-2">
                                        <span className="badge chg-badge-old px-2.5 py-1 font-monospace fs-11 fw-medium">
                                            {chg.oldVal}
                                        </span>
                                        <IconifyIcon icon="solar:arrow-right-linear" className="text-muted fs-14" />
                                        <span className="badge chg-badge-new px-2.5 py-1 font-monospace fs-11 fw-bold">
                                            {chg.newVal}
                                        </span>
                                    </div>
                                </td>
                                <td className="py-2.5 px-0 text-end">
                                    <button 
                                        type="button"
                                        className="btn btn-sm btn-outline-danger px-3 py-1 fs-11 fw-bold d-inline-flex align-items-center gap-1 shadow-sm transition-all"
                                        onClick={() => {
                                            onRevert(chg.recordId, chg.field, chg.subkey);
                                            if (pendingChanges.length <= 1) {
                                                onHide();
                                            }
                                        }}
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
        </AppModal>
    );
};

export default PendingChangesPanel;
