'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Badge, Card, CardBody, CardHeader, Form, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import AppModal from '@/components/ui/AppModal';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { guideAnchor } from '@/guidance/anchor';
import { showToast } from '../../utils/toast';
import { useModal } from '../../hooks/useModalView';
import { normalizeDocumentAttachments } from './documentHelpers';

function getFileIconMeta(att) {
  if (att.isImage) return { icon: 'solar:gallery-bold-duotone', color: 'text-info' };
  if (att.isPdf) return { icon: 'solar:file-text-bold-duotone', color: 'text-danger' };
  if (/\.(xlsx?|csv)$/i.test(att.name)) {
    return { icon: 'solar:document-add-bold-duotone', color: 'text-success' };
  }
  return { icon: 'solar:document-bold-duotone', color: 'text-primary' };
}

/**
 * Standard Architecture D Document Attachments Section (`DocumentAttachmentsSection`).
 *
 * Replaces fragmented per-module file upload/list/preview widgets across Vouchers,
 * Deliveries (POD), Vendor Bills, Purchase Orders, and Construction Documents.
 *
 * Uses `AppModal` for image/PDF preview (zero raw `<Modal>`) and `ActionConfirmModal`
 * for delete confirmation.
 */
export default function DocumentAttachmentsSection({
  title = 'Attachments',
  titleIcon = 'solar:paperclip-broken',
  attachments = [],
  loading = false,
  uploading: propUploading = false,
  readOnly = false,
  canUpload = true,
  canDelete = true,
  onUpload = null,
  onDelete = null,
  onDownload = null,
  accept = '.pdf,.png,.jpg,.jpeg,.webp,.xlsx,.xls,.csv,.doc,.docx',
  multiple = true,
  maxSizeMb = 10,
  showDescriptionInput = false,
  uploadLabel = 'Upload Attachment',
  emptyText = 'No attachments uploaded.',
  headerActions = null,
  bare = false,
  guideId,
  className = '',
}) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [description, setDescription] = useState('');
  const [internalUploading, setInternalUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const previewModal = useModal();
  const deleteModal = useModal();
  const [previewItem, setPreviewItem] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const normalized = useMemo(
    () => normalizeDocumentAttachments(attachments),
    [attachments]
  );

  // Manage object URL lifecycle for local File previews safely
  useEffect(() => {
    if (!previewModal.open || !previewItem) {
      setPreviewUrl('');
      return;
    }

    if (typeof File !== 'undefined' && previewItem.raw instanceof File) {
      const objectUrl = URL.createObjectURL(previewItem.raw);
      setPreviewUrl(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }

    setPreviewUrl(previewItem.url || '');
  }, [previewModal.open, previewItem]);

  const isUploading = Boolean(propUploading || internalUploading);
  const showUploadControls = Boolean(!readOnly && canUpload && typeof onUpload === 'function');
  const showDeleteControls = Boolean(!readOnly && canDelete && typeof onDelete === 'function');

  const processSelectedFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(Boolean);
    if (files.length === 0 || !showUploadControls) return;

    const maxBytes = maxSizeMb * 1024 * 1024;
    const oversized = files.filter((f) => maxSizeMb > 0 && f.size > maxBytes);
    if (oversized.length > 0) {
      showToast(
        `${oversized[0].name} exceeds the ${maxSizeMb} MB limit.`,
        'warning'
      );
      return;
    }

    setInternalUploading(true);
    try {
      await onUpload(multiple ? files : [files[0]], { description: description.trim() });
      setDescription('');
    } catch (err) {
      showToast(err?.message || 'Failed to upload attachment.', 'danger');
    } finally {
      setInternalUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !showDeleteControls) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.raw, deleteTarget);
      deleteModal.hide();
      setDeleteTarget(null);
    } catch (err) {
      showToast(err?.message || 'Failed to delete attachment.', 'danger');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenPreview = (att) => {
    setPreviewItem(att);
    previewModal.show();
  };

  const handleDownload = (att) => {
    if (typeof onDownload === 'function') {
      onDownload(att.raw, att);
      return;
    }
    if (att.url) {
      window.open(att.url, '_blank', 'noopener,noreferrer');
    }
  };

  const bodyContent = (
    <>
      {showUploadControls && (
        <div className="mb-3">
          {showDescriptionInput && (
            <Form.Group className="mb-2">
              <Form.Control
                size="sm"
                placeholder="Optional note or description for uploaded file..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isUploading}
              />
            </Form.Group>
          )}

          <div
            role="button"
            tabIndex={0}
            aria-label={uploadLabel}
            className={`border border-dashed rounded-3 p-3 text-center transition ${
              dragging ? 'border-primary bg-primary bg-opacity-10' : 'bg-body-tertiary'
            }`}
            style={{ cursor: isUploading ? 'wait' : 'pointer' }}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (!isUploading && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isUploading) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!isUploading) processSelectedFiles(e.dataTransfer?.files);
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              className="d-none"
              accept={accept}
              multiple={multiple}
              disabled={isUploading}
              onChange={(e) => processSelectedFiles(e.target.files)}
            />
            {isUploading ? (
              <div className="d-flex align-items-center justify-content-center gap-2 text-primary fs-13">
                <Spinner animation="border" size="sm" />
                <span>Uploading...</span>
              </div>
            ) : (
              <div className="d-flex flex-column align-items-center gap-1">
                <IconifyIcon icon="solar:cloud-upload-broken" className="fs-24 text-primary" />
                <div className="fw-medium text-body-emphasis fs-13">
                  Drop files here or click to browse
                </div>
                <small className="text-muted fs-11">
                  Max {maxSizeMb} MB per file
                </small>
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-4 text-muted fs-13">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading attachments...
        </div>
      ) : normalized.length === 0 ? (
        <div className="text-center py-3 text-muted fs-13">
          <IconifyIcon
            icon="solar:folder-open-broken"
            className="fs-24 opacity-50 d-block mx-auto mb-1"
          />
          {emptyText}
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {normalized.map((att) => {
            const { icon, color } = getFileIconMeta(att);
            const canPreview = Boolean(
              (att.isImage || att.isPdf) &&
                (att.url || (typeof File !== 'undefined' && att.raw instanceof File))
            );
            return (
              <div
                key={att.id}
                data-attachment-id={att.id}
                className="d-flex align-items-center justify-content-between gap-2 flex-wrap border rounded-2 px-3 py-2"
              >
                <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                  <IconifyIcon icon={icon} className={`fs-22 flex-shrink-0 ${color}`} />
                  <div className="min-w-0">
                    <div className="fw-medium text-body-emphasis fs-13 text-truncate">
                      {att.name}
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-wrap text-muted fs-11">
                      {att.sizeText && <span>{att.sizeText}</span>}
                      {att.uploadedAt && <span>{formatDateText(att.uploadedAt)}</span>}
                      {att.uploadedBy && <span>by {att.uploadedBy}</span>}
                      {att.description && <span className="text-truncate">{att.description}</span>}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  {canPreview && (
                    <AppButton
                      type="button"
                      variant="soft-info"
                      size="sm"
                      title="Preview"
                      aria-label={`Preview ${att.name}`}
                      onClick={() => handleOpenPreview(att)}
                    >
                      <IconifyIcon icon="solar:eye-broken" className="fs-15" />
                    </AppButton>
                  )}
                  {(att.url || typeof onDownload === 'function') && (
                    <AppButton
                      type="button"
                      variant="soft-primary"
                      size="sm"
                      title="Download"
                      aria-label={`Download ${att.name}`}
                      onClick={() => handleDownload(att)}
                    >
                      <IconifyIcon icon="solar:download-minimalistic-broken" className="fs-15" />
                    </AppButton>
                  )}
                  {showDeleteControls && (
                    <AppButton
                      type="button"
                      variant="soft-danger"
                      size="sm"
                      title="Delete"
                      aria-label={`Delete ${att.name}`}
                      onClick={() => {
                        setDeleteTarget(att);
                        deleteModal.show();
                      }}
                    >
                      <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-15" />
                    </AppButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unified AppModal File Preview */}
      <AppModal
        show={previewModal.open}
        onHide={() => {
          previewModal.hide();
          setPreviewItem(null);
        }}
        title={previewItem?.name || 'Preview Attachment'}
        icon={previewItem?.isImage ? 'solar:gallery-bold' : 'solar:file-text-bold'}
        size="lg"
        showSubmit={false}
        cancelLabel="Close"
        extraFooterActions={
          previewUrl ? (
            <AppButton
              type="button"
              variant="outline-primary"
              size="sm"
              icon="solar:square-top-down-broken"
              onClick={() => window.open(previewUrl, '_blank', 'noopener,noreferrer')}
            >
              Open in New Tab
            </AppButton>
          ) : null
        }
      >
        {previewItem?.isImage && previewUrl ? (
          <div className="text-center bg-dark rounded p-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={previewItem.name}
              className="img-fluid rounded"
              style={{ maxHeight: '68vh', objectFit: 'contain' }}
            />
          </div>
        ) : previewItem?.isPdf && previewUrl ? (
          <div style={{ height: '70vh' }}>
            <iframe
              src={previewUrl}
              title={previewItem.name}
              className="w-100 h-100 border-0 rounded"
            />
          </div>
        ) : (
          <div className="text-center py-4 text-muted fs-13">
            Preview is not available for this file format.
          </div>
        )}
      </AppModal>

      {/* Delete Attachment Confirmation */}
      <ActionConfirmModal
        show={deleteModal.open}
        onHide={() => {
          deleteModal.hide();
          setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        variant="danger"
        title="Delete Attachment"
        actionName="Delete"
        message="Are you sure you want to remove this attachment?"
        itemName={deleteTarget?.name || ''}
        submitting={deleting}
      />
    </>
  );

  if (bare) {
    return (
      <div className={className} {...guideAnchor(guideId)}>
        {bodyContent}
      </div>
    );
  }

  return (
    <Card className={`border-0 shadow-sm mb-3 ${className}`.trim()} {...guideAnchor(guideId)}>
      <CardHeader className="py-2 border-bottom bg-transparent d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <div className="d-flex align-items-center gap-2">
          {titleIcon && <IconifyIcon icon={titleIcon} className="fs-18 text-primary" />}
          <span className="fw-semibold text-body-emphasis fs-14">{title}</span>
          <Badge
            bg="primary"
            className="badge-soft-primary border border-primary border-opacity-25 fs-11 fw-normal"
          >
            {normalized.length} {normalized.length === 1 ? 'file' : 'files'}
          </Badge>
        </div>

        <div className="d-flex align-items-center gap-2">
          {headerActions}
          {showUploadControls && (
            <AppButton
              type="button"
              variant="soft-primary"
              size="sm"
              icon="solar:upload-minimalistic-broken"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadLabel}
            </AppButton>
          )}
        </div>
      </CardHeader>
      <CardBody className="p-3">{bodyContent}</CardBody>
    </Card>
  );
}
