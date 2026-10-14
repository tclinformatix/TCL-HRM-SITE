'use client';

import React, { useEffect, useState } from 'react';
import { Modal, Spinner } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AppButton from '@/components/ui/AppButton';
import { saveBlob } from '@/utils/downloadBlob';
import { guideAnchor } from '@/guidance/anchor';
import { leaveManagementApi } from '../utils/leaveManagementApi';

/**
 * Previews a leave request document inside a modal.
 *
 * The file is fetched as a blob through the authenticated preview endpoint and shown
 * from a local object URL, so the storage URL it lives at never reaches the page.
 */
const LeaveDocumentPreviewModal = ({ show, onHide, leaveId, document: doc }) => {
    const [state, setState] = useState({ loading: false, error: '', blob: null, url: '', filename: '' });

    useEffect(() => {
        if (!show || !doc?.id || !leaveId) return undefined;

        let objectUrl = '';
        let cancelled = false;
        setState({ loading: true, error: '', blob: null, url: '', filename: doc.name || '' });

        leaveManagementApi
            .getDocumentBlob(leaveId, doc.id, doc.name || 'document')
            .then(({ blob, filename }) => {
                if (cancelled) return;
                objectUrl = URL.createObjectURL(blob);
                setState({ loading: false, error: '', blob, url: objectUrl, filename: doc.name || filename });
            })
            .catch((err) => {
                if (cancelled) return;
                setState({ loading: false, error: err.message || 'Failed to load document.', blob: null, url: '', filename: doc.name || '' });
            });

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [show, leaveId, doc?.id, doc?.name]);

    const mimeType = state.blob?.type || '';
    const isImage = mimeType.startsWith('image/');
    const isPdf = mimeType === 'application/pdf';

    return (
        <Modal show={show} onHide={onHide} centered size="lg" backdrop>
            <Modal.Header closeButton className="py-2 px-3">
                <Modal.Title className="fs-14 fw-semibold text-truncate d-flex align-items-center gap-2">
                    <IconifyIcon
                        icon={isPdf ? 'solar:file-text-bold-duotone' : isImage ? 'solar:gallery-bold-duotone' : 'solar:document-text-bold-duotone'}
                        className={`fs-18 ${isPdf ? 'text-danger' : 'text-info'}`}
                    />
                    <span className="text-truncate">{state.filename || doc?.name || 'Document'}</span>
                </Modal.Title>
            </Modal.Header>
            <Modal.Body className="p-3 text-center bg-light">
                {state.loading ? (
                    <div className="py-5 text-muted">
                        <Spinner animation="border" size="sm" className="me-2" />
                        Loading document...
                    </div>
                ) : state.error ? (
                    <div className="py-5 text-danger fs-13">
                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-32 d-block mx-auto mb-2" />
                        {state.error}
                    </div>
                ) : isImage && state.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={state.url}
                        alt={state.filename}
                        className="img-fluid rounded border shadow-sm"
                        style={{ maxHeight: '72vh', objectFit: 'contain' }}
                    />
                ) : isPdf && state.url ? (
                    <iframe src={state.url} title={state.filename} className="w-100 border-0 rounded" style={{ height: '72vh' }} />
                ) : state.url ? (
                    <div className="py-5 text-muted fs-13">
                        <IconifyIcon icon="solar:document-text-broken" className="fs-48 d-block mx-auto mb-2" />
                        Preview is not available for this file type. Download it to view.
                    </div>
                ) : null}
            </Modal.Body>
            <Modal.Footer className="py-2 px-3 d-flex justify-content-between align-items-center">
                <small className="text-muted fs-12">Click outside or press Esc to close</small>
                {state.blob && (
                    <AppButton
                        {...guideAnchor('employee-leave-management/detail.document_download')}
                        size="sm"
                        variant="primary"
                        icon="solar:download-broken"
                        onClick={() => saveBlob(state.blob, state.filename || 'document')}
                    >
                        Download
                    </AppButton>
                )}
            </Modal.Footer>
        </Modal>
    );
};

export default LeaveDocumentPreviewModal;
