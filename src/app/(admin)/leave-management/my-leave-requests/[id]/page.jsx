'use client';

import React, { useState } from 'react';
import { Row, Col, Card, Modal } from 'react-bootstrap';
import { CrudDetailsPage, AppButton, IconifyIcon, useModal } from '@/core';
import { MY_LEAVE_REQUESTS_CONFIG } from '../config/module.config';
import { myLeaveRequestDetailConfig } from '../config/detail.config';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import EditLeaveRequestModal from '../modals/EditLeaveRequestModal';
import LeaveSignatoryModal from '../../employee-leave-management/modals/LeaveSignatoryModal';
import { guideAnchor } from '@/guidance/anchor';

/**
 * My Leave Request Details Page
 * Implemented with universal CrudDetailsPage (Archetype A):
 * - Declarative KPI metrics strip and structured sections
 * - Auto-wired workflow actions (Cancel, Edit, History, Export)
 * - Signatory approvals modal integration via headerExtra at top right
 * - Supporting documents display with lightbox preview
 */
export default function MyLeaveRequestDetailsPage() {
  const signatoryModal = useModal();
  const [previewImage, setPreviewImage] = useState({ show: false, url: '', name: '' });

  return (
    <CrudDetailsPage
      config={MY_LEAVE_REQUESTS_CONFIG}
      detailConfig={myLeaveRequestDetailConfig}
      api={myLeaveRequestApi}
      EditModal={EditLeaveRequestModal}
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
                  const isImage = /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(docName) || /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(docUrl);

                  return (
                    <Col xs={12} sm={6} lg={4} key={idx}>
                      <div
                        className="p-2.5 rounded border bg-light d-flex align-items-center justify-content-between"
                        style={{ cursor: docUrl ? 'pointer' : 'default' }}
                        onClick={() => {
                          if (!docUrl) return;
                          if (isImage) {
                            setPreviewImage({ show: true, url: docUrl, name: docName });
                          } else {
                            window.open(docUrl, '_blank', 'noopener,noreferrer');
                          }
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                          <IconifyIcon
                            icon={isImage ? 'solar:gallery-bold-duotone' : 'solar:file-text-bold-duotone'}
                            className={`fs-20 flex-shrink-0 ${isImage ? 'text-info' : 'text-primary'}`}
                          />
                          <span className="fw-medium text-dark text-truncate fs-12" title={docName}>
                            {docName}
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                          {isImage && docUrl && (
                            <button
                              type="button"
                              className="btn btn-sm btn-icon btn-light rounded-circle border"
                              title="Preview"
                              onClick={() => setPreviewImage({ show: true, url: docUrl, name: docName })}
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
                              className="btn btn-sm btn-icon btn-light rounded-circle border"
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
      extraModals={({ record, reload }) => {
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
              onActionSuccess={reload}
            />

            {/* Lightbox Image Preview Modal */}
            <Modal
              show={previewImage.show}
              onHide={() => setPreviewImage({ show: false, url: '', name: '' })}
              centered
              size="lg"
            >
              <Modal.Header closeButton className="py-2 px-3">
                <Modal.Title className="fs-14 fw-semibold text-truncate d-flex align-items-center gap-2">
                  <IconifyIcon icon="solar:gallery-bold-duotone" className="fs-18 text-info" />
                  {previewImage.name}
                </Modal.Title>
              </Modal.Header>
              <Modal.Body className="p-3 text-center bg-light">
                {previewImage.url && (
                  <img
                    src={previewImage.url}
                    alt={previewImage.name}
                    className="img-fluid rounded border shadow-sm"
                    style={{ maxHeight: '75vh', objectFit: 'contain' }}
                  />
                )}
              </Modal.Body>
            </Modal>
          </>
        );
      }}
    />
  );
}
