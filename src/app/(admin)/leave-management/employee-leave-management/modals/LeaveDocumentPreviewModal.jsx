'use client';

import React, { useEffect, useState } from 'react';
import { Spinner } from 'react-bootstrap';
import { AppModal, AppButton, IconifyIcon } from '@/core';
import { saveBlob } from '@/utils/downloadBlob';
import { guideAnchor } from '@/guidance/anchor';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const INITIAL_STATE = { loading: false, error: '', blob: null, url: '', filename: '' };

/**
 * Previews a leave request document inside a standardized AppModal.
 *
 * The file is fetched as a blob through the authenticated preview endpoint and shown
 * from a local object URL, so the storage URL it lives at never reaches the page.
 */
const LeaveDocumentPreviewModal = ({
  show,
  onHide,
  leaveId,
  document: doc,
  fetchBlob = leaveManagementApi.getDocumentBlob,
  downloadAnchor = 'employee-leave-management/detail.document_download',
}) => {
  const [state, setState] = useState(INITIAL_STATE);

  useEffect(() => {
    if (!show || !doc?.id || !leaveId) {
      setState(INITIAL_STATE);
      return undefined;
    }

    let objectUrl = '';
    let cancelled = false;
    setState({ loading: true, error: '', blob: null, url: '', filename: doc.name || '' });

    fetchBlob(leaveId, doc.id, doc.name || 'document')
      .then(({ blob, filename }) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setState({ loading: false, error: '', blob, url: objectUrl, filename: doc.name || filename });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          loading: false,
          error: err?.message || 'Failed to load document.',
          blob: null,
          url: '',
          filename: doc.name || '',
        });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setState(INITIAL_STATE);
    };
  }, [show, leaveId, doc?.id, doc?.name, fetchBlob]);

  const mimeType = state.blob?.type || '';
  const isImage = mimeType.startsWith('image/');
  const isPdf = mimeType === 'application/pdf';

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      title={
        <span className="fs-14 fw-semibold text-truncate d-flex align-items-center gap-2">
          <IconifyIcon
            icon={
              isPdf
                ? 'solar:file-text-bold-duotone'
                : isImage
                ? 'solar:gallery-bold-duotone'
                : 'solar:document-text-bold-duotone'
            }
            className={`fs-18 ${isPdf ? 'text-danger' : 'text-info'}`}
          />
          <span className="text-truncate">{state.filename || doc?.name || 'Document'}</span>
        </span>
      }
      footer={
        <div className="d-flex justify-content-between align-items-center w-100">
          <small className="text-muted fs-12">Press Esc or click Close to dismiss</small>
          <div className="d-flex align-items-center gap-2">
            {state.blob && (
              <AppButton
                {...guideAnchor(downloadAnchor)}
                size="sm"
                variant="primary"
                icon="solar:download-broken"
                onClick={() => saveBlob(state.blob, state.filename || 'document')}
              >
                Download
              </AppButton>
            )}
            <AppButton size="sm" variant="light" onClick={onHide}>
              Close
            </AppButton>
          </div>
        </div>
      }
    >
      <div className="text-center bg-body-tertiary rounded p-3">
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
          <iframe
            src={state.url}
            title={state.filename}
            className="w-100 border-0 rounded"
            style={{ height: '72vh' }}
          />
        ) : state.url ? (
          <div className="py-5 text-muted fs-13">
            <IconifyIcon icon="solar:document-text-broken" className="fs-48 d-block mx-auto mb-2" />
            Preview is not available for this file type. Download it to view.
          </div>
        ) : null}
      </div>
    </AppModal>
  );
};

export default LeaveDocumentPreviewModal;
