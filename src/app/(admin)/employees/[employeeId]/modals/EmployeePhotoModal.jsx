'use client';

import React from 'react';
import { Modal } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';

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
    const handleDownloadPhoto = async () => {
        if (!photoSrc) return;
        try {
            const response = await fetch(photoSrc);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            const ext = photoSrc.includes('.png') ? 'png' : 'jpg';
            a.download = `${employeeId || 'employee'}_photo.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            window.open(photoSrc, '_blank');
        }
    };

    return (
        <Modal
            show={show}
            onHide={onHide}
            centered
            size="md"
            contentClassName={isDark ? 'bg-dark text-light border-secondary' : ''}
        >
            <Modal.Header closeButton closeVariant={isDark ? 'white' : undefined} className="border-0 pb-0">
                <Modal.Title className="fs-15 fw-bold d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:user-circle-bold" className="text-primary fs-20" />
                    <span>{employeeName}</span>
                    {employeeId && (
                        <span className="badge bg-light text-secondary border font-monospace fs-11 px-2 py-0.5 ms-1">
                            #{employeeId}
                        </span>
                    )}
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="pt-3 pb-3 text-center">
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
            </Modal.Body>
            <Modal.Footer className="border-0 pt-0 d-flex justify-content-between">
                <div className="d-flex gap-2">
                    {photoSrc && (
                        <>
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                icon="solar:arrow-right-up-broken"
                                onClick={() => window.open(photoSrc, '_blank')}
                                title="Open photo in full tab"
                            >
                                Full Size
                            </AppButton>
                            <AppButton
                                variant="outline-secondary"
                                size="sm"
                                icon="solar:download-minimalistic-broken"
                                onClick={handleDownloadPhoto}
                                title="Download photo"
                            >
                                Download
                            </AppButton>
                        </>
                    )}
                </div>
                <div className="d-flex gap-2">
                    {canUpdate && onChangePhoto && (
                        <AppButton
                            variant="soft-primary"
                            size="sm"
                            icon="solar:camera-bold"
                            onClick={() => {
                                onHide();
                                onChangePhoto();
                            }}
                        >
                            Change Photo
                        </AppButton>
                    )}
                    <AppButton
                        variant="light"
                        size="sm"
                        onClick={onHide}
                    >
                        Close
                    </AppButton>
                </div>
            </Modal.Footer>
        </Modal>
    );
};

export default EmployeePhotoModal;
