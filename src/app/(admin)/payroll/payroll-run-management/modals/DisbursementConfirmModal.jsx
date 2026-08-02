'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

export const DisbursementConfirmModal = ({
    show,
    onHide,
    employeeCount,
    onSubmit
}) => {
    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
        }
        onSubmit();
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Confirm Disbursement"
            showFooter={true}
            submitLabel="Confirm & Disburse"
            submitVariant="success"
            onSubmit={handleSubmit}
            cancelLabel="Cancel"
            cancelVariant="outline-secondary"
            centered={true}
            size="md"
        >
            <div className="text-center py-3">
                <div className="d-flex align-items-center justify-content-center rounded-circle mx-auto mb-3" style={{ width: '56px', height: '56px', backgroundColor: 'rgba(25, 135, 84, 0.1)', color: '#198754' }}>
                    <IconifyIcon icon="solar:dollar-minimalistic-broken" width="32" height="32" />
                </div>
                <h5 className="fw-bold text-dark mb-2">Process Disbursement?</h5>
                <p className="text-muted fs-13 mb-0 px-2">
                    You are about to mark <strong>{employeeCount}</strong> employee(s) as paid. This action will disburse their net wages and cannot be undone. Are you sure you want to proceed?
                </p>
            </div>
        </AppModal>
    );
};

export default DisbursementConfirmModal;
