'use client';

import React from 'react';
import AppModal from '@/components/ui/AppModal';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EmployeePhotoModal = ({
    show,
    onHide,
    photoSrc,
    employeeName,
    employeeId,
    designationName,
    departmentName,
    companyName,
    canUpdate,
    onChangePhoto,
    isDark = false,
}) => {
    const modalTitle = (
        <div className="d-flex align-items-center gap-2">
            <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-20" />
            <span className="fs-15 fw-bold">{employeeName}</span>
            {employeeId && (
                <span className={`badge border font-monospace fs-11 px-2 py-0.5 ms-1 ${isDark ? 'bg-dark text-light border-secondary' : 'bg-body-tertiary text-secondary'}`}>
                    #{employeeId}
                </span>
            )}
        </div>
    );

    return (
        <AppModal
            show={show}
            onHide={onHide}
            centered
            size="md"
            title={modalTitle}
            showSubmit={false}
            cancelLabel="Close"
            cancelVariant="outline-secondary"
            extraRight={
                canUpdate && onChangePhoto ? (
                    <AppButton
                        variant="soft-primary"
                        icon="solar:camera-bold"
                        onClick={() => {
                            onHide();
                            onChangePhoto();
                        }}
                    >
                        Change Photo
                    </AppButton>
                ) : null
            }
        >
            <div className="text-center">
                {/* Photo Container */}
                <div
                    className="position-relative mx-auto rounded-3 overflow-hidden d-flex align-items-center justify-content-center"
                    style={{
                        backgroundColor: isDark ? '#0f172a' : '#f8fafc',
                        border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
                        minHeight: '280px',
                        maxHeight: '65vh',
                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)',
                    }}
                >
                    {photoSrc && (
                        <img
                            src={photoSrc}
                            alt={employeeName}
                            style={{
                                maxWidth: '100%',
                                maxHeight: '65vh',
                                objectFit: 'contain',
                                display: 'block',
                                borderRadius: '6px',
                            }}
                        />
                    )}
                </div>

                {/* Subtitle / Employee Info */}
                <div className="mt-3 text-muted fs-12 d-flex justify-content-center align-items-center gap-2 flex-wrap">
                    {designationName && <span>{designationName}</span>}
                    {departmentName && departmentName !== 'Not Assigned' && (
                        <>
                            <span>&middot;</span>
                            <span>{departmentName}</span>
                        </>
                    )}
                    {companyName && (
                        <>
                            <span>&middot;</span>
                            <span>{companyName}</span>
                        </>
                    )}
                </div>
            </div>
        </AppModal>
    );
};

export default EmployeePhotoModal;
