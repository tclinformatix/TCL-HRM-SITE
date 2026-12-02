'use client';

import React, { useState, useMemo } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { CrudDetailsPage, AppButton, AppModal, IconifyIcon, useModal, showToast } from '@/core';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';
import { myLeaveRequestDetailConfig } from '../config/detail.config';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import EditLeaveRequestModal from '../modals/EditLeaveRequestModal';
import LeaveSignatoryModal from '../../employee-leave-management/modals/LeaveSignatoryModal';
import LeaveDocumentPreviewModal from '../../employee-leave-management/modals/LeaveDocumentPreviewModal';
import { guideAnchor } from '@/guidance/anchor';

/**
 * My Leave Request Details Page
 * Implemented with universal CrudDetailsPage (Archetype A):
 * - Declarative KPI metrics strip and structured sections
 * - Auto-wired workflow actions (Cancel, Edit, History, Export PDF)
 * - Signatory approvals modal integration via headerExtra at top right
 * - Supporting documents display with authenticated blob preview & AppModal lightbox
 */
export default function MyLeaveRequestDetailsPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const leaveId = params?.id;

  const signatoryModal = useModal();
  const [previewImage, setPreviewImage] = useState({ show: false, url: '', name: '' });
  const [previewSavedDoc, setPreviewSavedDoc] = useState(null);

  const customHandlers = useMemo(
    () => ({
      export: async () => {
        if (!leaveId) return;
        try {
          const outcome = await myLeaveRequestApi.exportPdf(leaveId);
          if (outcome?.queued) {
            showToast(outcome.detail || 'PDF export queued. It will download shortly.', 'info');
          } else {
            showToast('Leave request PDF exported successfully.', 'success');
          }
        } catch (err) {
          showToast(err?.message || 'Failed to export leave request to PDF.', 'danger');
        }
      },
    }),
    [leaveId]
  );

  return (
    <CrudDetailsPage
      config={MY_LEAVE_REQUESTS_CONFIG}
      detailConfig={myLeaveRequestDetailConfig}
      api={myLeaveRequestApi}
      EditModal={EditLeaveRequestModal}
      customHandlers={customHandlers}
      headerExtra={({ record }) => {
        const approvals = Array.isArray(record?.approvals) ? record.approvals : [];
        if (approvals.length === 0) return null;
        return (
          <AppButton
            {...guideAnchor('my-leave-requests/detail.signatories')}
            variant="soft-primary"
            size="sm"
            icon="solar:users-group-two-rounded-broken"
            onClick={signatoryModal.show}
            title="Signatory Approvals"
            className="d-inline-flex align-items-center text-nowrap gap-1"
          >
            <span>Signatory Approvals</span>
          </AppButton>
        );
      }}
      afterSections={({ record }) => {
        const documents = Array.isArray(record?.documents) ? record.documents : [];
        if (documents.length === 0) return null;

        return (
          <Card className="border shadow-none mb-3" {...guideAnchor('my-leave-requests/detail.documents')}>
            <Card.Header className="bg-transparent py-2 px-3 border-bottom d-flex align-items-center justify-content-between">
              <h6 className="card-title mb-0 fs-13 fw-semibold d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-16" />
                Supporting Documents ({documents.length})
              </h6>
            </Card.Header>
            <Card.Body className="p-3">
              <Row className="g-2">
                {documents.map((doc, idx) => {
                  const docUrl = typeof doc === 'string' ? doc : doc?.file || doc?.document || doc?.url || '';
                  const docName = doc?.name || `Document #${idx + 1}`;
                  const hasProtectedId = Boolean(doc && typeof doc === 'object' && doc.id);
                  const isImage =
                    /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(docName) ||
                    /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(docUrl);

                  const handleOpenDoc = () => {
                    if (hasProtectedId && !docUrl) {
                      setPreviewSavedDoc(doc);
                      return;
                    }
                    if (!docUrl) return;
                    if (isImage) {
                      setPreviewImage({ show: true, url: docUrl, name: docName });
                    } else {
                      window.open(docUrl, '_blank', 'noopener,noreferrer');
                    }
                  };

                  return (
                    <Col xs={12} sm={6} lg={4} key={doc?.id ?? idx}>
                      <div
                        role="button"
                        tabIndex={0}
                        className="p-2.5 rounded border bg-body-tertiary d-flex align-items-center justify-content-between"
                        style={{ cursor: docUrl || hasProtectedId ? 'pointer' : 'default' }}
                        onClick={handleOpenDoc}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenDoc();
                          }
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                          <IconifyIcon
                            icon={isImage ? 'solar:gallery-bold-duotone' : 'solar:file-text-bold-duotone'}
                            className={`fs-20 flex-shrink-0 ${isImage ? 'text-info' : 'text-primary'}`}
                          />
                          <span className="fw-medium text-body text-truncate fs-12" title={docName}>
                            {docName}
                          </span>
                        </div>
                        <div
                          className="d-flex align-items-center gap-1 flex-shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(isImage || hasProtectedId) && (docUrl || hasProtectedId) && (
                            <button
                              type="button"
                              className="btn btn-sm btn-icon btn-subtle-secondary rounded-circle border"
                              title="Preview"
                              onClick={handleOpenDoc}
                            >
                              <IconifyIcon icon="solar:eye-broken" className="fs-13 text-primary" />
                            </button>
                          )}
                          {docUrl && (
                            <a
                              href={docUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="btn btn-sm btn-icon btn-subtle-secondary rounded-circle border"
                              title="Download"
                            >
                              <IconifyIcon icon="solar:download-broken" className="fs-13 text-muted" />
                            </a>
                          )}
                        </div>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            </Card.Body>
          </Card>
        );
      }}
      extraModals={({ record, reload, id }) => {
        const approvals = Array.isArray(record?.approvals) ? record.approvals : [];
        return (
          <>
            {/* Leave Signatory Modal */}
            <LeaveSignatoryModal
              show={signatoryModal.open}
              onHide={signatoryModal.hide}
              approvals={approvals}
              leaveId={record?.id}
              status={record?.status}
              guideId="my-leave-requests/detail"
              onActionSuccess={async () => {
                queryClient.invalidateQueries({ queryKey: [MY_LEAVE_REQUESTS_CONFIG.queryKey] });
                await reload();
              }}
            />

            {/* Authenticated Blob Document Preview Modal (when backend returns { id, name }) */}
            <LeaveDocumentPreviewModal
              show={Boolean(previewSavedDoc)}
              onHide={() => setPreviewSavedDoc(null)}
              leaveId={id}
              document={previewSavedDoc}
              fetchBlob={myLeaveRequestApi.getDocumentBlob}
              downloadAnchor="my-leave-requests/detail.document_download"
            />

            {/* Lightbox Image Preview Modal via @/core AppModal */}
            <AppModal
              show={previewImage.show}
              onHide={() => setPreviewImage({ show: false, url: '', name: '' })}
              size="lg"
              showSubmit={false}
              cancelLabel="Close"
              title={
                <span className="fs-14 fw-semibold text-truncate d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:gallery-bold-duotone" className="fs-18 text-info" />
                  <span className="text-truncate">{previewImage.name}</span>
                </span>
              }
              footer={
                <div className="d-flex justify-content-end gap-2 w-100">
                  {previewImage.url && (
                    <a
                      href={previewImage.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                    >
                      <IconifyIcon icon="solar:download-broken" className="fs-14" />
                      <span>Download</span>
                    </a>
                  )}
                  <AppButton
                    size="sm"
                    variant="light"
                    onClick={() => setPreviewImage({ show: false, url: '', name: '' })}
                  >
                    Close
                  </AppButton>
                </div>
              }
            >
              <div className="p-3 text-center bg-body-tertiary rounded">
                {previewImage.url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewImage.url}
                    alt={previewImage.name}
                    className="img-fluid rounded border shadow-sm"
                    style={{ maxHeight: '75vh', objectFit: 'contain' }}
                  />
                )}
              </div>
            </AppModal>
          </>
        );
      }}
    />
  );
}
