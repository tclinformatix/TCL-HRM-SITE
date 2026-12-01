'use client';

import React, { useState, useMemo } from 'react';
import { Row, Col, Badge } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  CrudDetailsPage,
  useModal,
  AppButton,
  IconifyIcon,
  showToast,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';

import { EMPLOYEE_LEAVE_MANAGEMENT_CONFIG } from '../config/module.config';
import { leaveManagementDetailConfig } from '../config/detail.config';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import EditLeaveModal from '../modals/EditLeaveModal';
import LeaveSignatoryModal from '../modals/LeaveSignatoryModal';
import LeaveDocumentPreviewModal from '../modals/LeaveDocumentPreviewModal';
import LeaveHistorySection from '../components/LeaveHistorySection';
import LeaveAvailabilitySection from '../components/LeaveAvailabilitySection';

const getDocInfo = (doc, idx) => {
  const docName = doc?.name || `Document #${idx + 1}`;
  const ext = docName.split('.').pop()?.toLowerCase() || '';
  const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext);

  let icon = 'solar:document-text-bold-duotone';
  let iconBg = 'bg-primary-subtle text-primary';
  let badgeBg = 'primary-subtle';
  let badgeText = 'primary';

  if (['pdf'].includes(ext)) {
    icon = 'solar:file-text-bold-duotone';
    iconBg = 'bg-danger-subtle text-danger';
    badgeBg = 'danger-subtle';
    badgeText = 'danger';
  } else if (isImage) {
    icon = 'solar:gallery-bold-duotone';
    iconBg = 'bg-info-subtle text-info';
    badgeBg = 'info-subtle';
    badgeText = 'info';
  } else if (['doc', 'docx'].includes(ext)) {
    icon = 'solar:document-bold-duotone';
    iconBg = 'bg-primary-subtle text-primary';
    badgeBg = 'primary-subtle';
    badgeText = 'primary';
  } else if (['xls', 'xlsx', 'csv'].includes(ext)) {
    icon = 'solar:table-bold-duotone';
    iconBg = 'bg-success-subtle text-success';
    badgeBg = 'success-subtle';
    badgeText = 'success';
  } else if (['zip', 'rar', '7z'].includes(ext)) {
    icon = 'solar:archive-bold-duotone';
    iconBg = 'bg-warning-subtle text-warning';
    badgeBg = 'warning-subtle';
    badgeText = 'warning';
  }

  return { docName, ext: ext ? ext.toUpperCase() : 'FILE', icon, iconBg, badgeBg, badgeText };
};

export default function LeaveManagementDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const leaveId = params?.id;
  const urlCompanyId = searchParams?.get('company_id') || searchParams?.get('company') || '';

  const signatoryModal = useModal();
  const [previewDoc, setPreviewDoc] = useState(null);

  const customHandlers = useMemo(
    () => ({
      export: async () => {
        if (!leaveId) return;
        try {
          const outcome = await leaveManagementApi.exportPdf(leaveId);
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
      config={EMPLOYEE_LEAVE_MANAGEMENT_CONFIG}
      detailConfig={leaveManagementDetailConfig}
      api={leaveManagementApi}
      EditModal={EditLeaveModal}
      customHandlers={customHandlers}
      headerExtra={({ record }) =>
        record?.approvals?.length > 0 ? (
          <AppButton
            {...guideAnchor('employee-leave-management/detail.signatories_button')}
            variant="soft-primary"
            size="sm"
            icon="solar:users-group-two-rounded-broken"
            onClick={signatoryModal.show}
            title="Signatory Approvals"
            className="d-inline-flex align-items-center text-nowrap gap-1"
          >
            <span>Signatory Approvals</span>
          </AppButton>
        ) : null
      }
      extraModals={({ record, reload, id }) => (
        <>
          <LeaveSignatoryModal
            show={signatoryModal.open}
            onHide={signatoryModal.hide}
            approvals={Array.isArray(record?.approvals) ? record.approvals : []}
            leaveId={id}
            status={record?.status}
            onActionSuccess={async () => {
              queryClient.invalidateQueries({ queryKey: [EMPLOYEE_LEAVE_MANAGEMENT_CONFIG.queryKey] });
              await reload();
            }}
          />

          <LeaveDocumentPreviewModal
            show={Boolean(previewDoc)}
            onHide={() => setPreviewDoc(null)}
            leaveId={id}
            document={previewDoc}
          />
        </>
      )}
    >
      {({ record }) => {
        const documents = Array.isArray(record?.documents) ? record.documents : [];
        const companyId =
          record?.company_id ||
          record?.company?.id ||
          (typeof record?.company === 'string' || typeof record?.company === 'number'
            ? record.company
            : '') ||
          urlCompanyId;

        return (
          <>
            {documents.length > 0 && (
              <Row className="g-3 mb-3">
                <Col xs={12}>
                  <div className="card border shadow-none p-3 mb-0">
                    <h6 className="fw-semibold mb-3 d-flex align-items-center gap-2">
                      <IconifyIcon icon="solar:document-text-broken" className="fs-18 text-primary" />
                      Supporting Documents ({documents.length})
                    </h6>
                    <div
                      className="d-flex flex-column gap-2"
                      {...guideAnchor('employee-leave-management/detail.documents')}
                    >
                      {documents.map((doc, idx) => {
                        const { docName, ext, icon, iconBg, badgeBg, badgeText } = getDocInfo(doc, idx);
                        return (
                          <div
                            key={doc?.id ?? idx}
                            role="button"
                            tabIndex={0}
                            className="p-2 rounded-2 border bg-body-tertiary d-flex align-items-center justify-content-between gap-2"
                            title="Preview document"
                            onClick={() => setPreviewDoc(doc)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setPreviewDoc(doc);
                              }
                            }}
                          >
                            <div className="d-flex align-items-center gap-2 overflow-hidden min-w-0 flex-grow-1">
                              <div
                                className={`rounded-2 d-flex align-items-center justify-content-center flex-shrink-0 ${iconBg}`}
                                style={{ width: '34px', height: '34px' }}
                              >
                                <IconifyIcon icon={icon} className="fs-18" />
                              </div>
                              <span className="fw-semibold text-body text-truncate fs-13" title={docName}>
                                {docName}
                              </span>
                              <Badge
                                bg={badgeBg}
                                text={badgeText}
                                className="px-2 py-0.5 fs-10 fw-semibold text-uppercase flex-shrink-0"
                              >
                                {ext}
                              </Badge>
                            </div>
                            <IconifyIcon icon="solar:eye-broken" className="fs-16 text-primary flex-shrink-0" />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Col>
              </Row>
            )}

            {/* Leave History & Availability Sections */}
            <Row className="g-3">
              <Col xs={12}>
                <LeaveHistorySection leaveId={record?.id} companyId={companyId} />
              </Col>
              <Col xs={12}>
                <LeaveAvailabilitySection leaveId={record?.id} refreshKey={record} />
              </Col>
            </Row>
          </>
        );
      }}
    </CrudDetailsPage>
  );
}
