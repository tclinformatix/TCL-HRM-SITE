'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Row, Col, Table, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { showToast } from '@/utils/toast';
import { guideAnchor } from '@/guidance/anchor';

const extractBulkErrorMessage = (err, fallback) => {
  const raw = err?.detail || err?.message || fallback;
  if (typeof raw !== 'string') return fallback;
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.detail) return String(parsed.detail);
      if (parsed?.message) return String(parsed.message);
      const firstKey = Object.keys(parsed)[0];
      if (firstKey) {
        const firstVal = parsed[firstKey];
        return Array.isArray(firstVal) ? String(firstVal[0]) : String(firstVal);
      }
    } catch {
      // Fall through to raw string
    }
  }
  return raw;
};

/**
 * Reusable two-phase modal for bulk row actions:
 * 1) Confirmation phase: summary notice, selected rows preview table, optional comments/remarks input.
 * 2) Results phase: succeeded/failed KPI summary cards + per-row result table.
 */
const BulkActionModal = ({
  show,
  onHide,
  action = 'approve',
  selectedRows = [],
  rowKey = (row, idx) => row?.pk ?? row?.id ?? idx,
  title,
  icon,
  variant = 'primary',
  submitLabel,
  submitIcon,
  intro = null,
  notice = null,
  previewTitle = null,
  previewMaxHeight = 220,
  previewColumns = [],
  commentField = null,
  emptySelectionMessage = 'No records selected.',
  onConfirm,
  formatError,
  errorFallback = 'Failed to complete bulk action.',
  onSuccess,
  resultTitle = 'Bulk Action Results',
  resultColumns = [],
  resultRowKey = (item, idx) => item?.id ?? idx,
  successSubtext = '',
  failedSubtext = '',
  guideId,
}) => {
  const defaultComment = commentField?.defaultValue ?? '';
  const [comment, setComment] = useState(defaultComment);
  const [commentError, setCommentError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState(null);

  useEffect(() => {
    if (show) {
      setComment(defaultComment);
      setCommentError('');
      setSubmitError('');
      setResults(null);
      setSubmitting(false);
    }
  }, [show, action, defaultComment]);

  const rowsById = useMemo(
    () => Object.fromEntries(selectedRows.map((row, idx) => [rowKey(row, idx), row])),
    [selectedRows, rowKey]
  );

  const handleConfirm = async () => {
    if (commentField?.required && !comment.trim()) {
      setCommentError(commentField.requiredError || `${commentField.label || 'Comments'} is required.`);
      return;
    }

    if (!selectedRows.length) {
      if (emptySelectionMessage) {
        showToast(emptySelectionMessage, 'warning');
      }
      return;
    }

    setSubmitting(true);
    setCommentError('');
    setSubmitError('');

    try {
      const outcome = await onConfirm({
        action,
        rows: selectedRows,
        comment: comment.trim(),
      });

      if (outcome?.toastMessage) {
        showToast(outcome.toastMessage, outcome.toastVariant || 'success');
      }

      onSuccess?.(outcome);

      if (outcome?.showResults) {
        setResults(outcome);
      } else {
        onHide?.();
      }
    } catch (err) {
      const errMsg = formatError
        ? formatError(err, errorFallback)
        : extractBulkErrorMessage(err, errorFallback);
      showToast(errMsg, 'danger');
      if (commentField) {
        setCommentError(errMsg);
      } else {
        setSubmitError(errMsg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (results) {
    const items = results.items || [];
    return (
      <AppModal
        show={show}
        onHide={onHide}
        title={resultTitle}
        size="lg"
        showSubmit={false}
        cancelLabel="Close"
      >
        <div className="d-flex flex-column gap-3">
          <Row className="g-2">
            <Col sm={6}>
              <div className="p-3 bg-success-subtle border border-success-subtle rounded d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-success fw-semibold fs-13">Successful</div>
                  {successSubtext && <small className="text-muted">{successSubtext}</small>}
                </div>
                <h3 className="mb-0 text-success fw-bold">{results.succeededCount ?? 0}</h3>
              </div>
            </Col>
            <Col sm={6}>
              <div className="p-3 bg-danger-subtle border border-danger-subtle rounded d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-danger fw-semibold fs-13">Failed</div>
                  {failedSubtext && <small className="text-muted">{failedSubtext}</small>}
                </div>
                <h3 className="mb-0 text-danger fw-bold">{results.failedCount ?? 0}</h3>
              </div>
            </Col>
          </Row>

          {items.length > 0 && (
            <div className="table-responsive border rounded" style={{ maxHeight: 320 }}>
              <Table hover size="sm" className="mb-0 align-middle">
                <thead className="bg-body-tertiary sticky-top">
                  <tr>
                    <th style={{ width: 40 }}>#</th>
                    {resultColumns.map((col) => (
                      <th
                        key={col.key}
                        style={col.headerStyle}
                        className={col.headerClassName}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={resultRowKey(item, idx)}>
                      <td>{idx + 1}</td>
                      {resultColumns.map((col) => (
                        <td key={col.key} className={col.cellClassName}>
                          {col.render(item, idx, rowsById)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </div>
      </AppModal>
    );
  }

  const noticeAlert =
    notice &&
    (React.isValidElement(notice) ? (
      notice
    ) : (
      <Alert
        variant={notice.variant || 'info'}
        className="mb-0 d-flex align-items-center gap-2"
      >
        {notice.icon !== false && (
          <IconifyIcon
            icon={notice.icon || 'solar:info-circle-bold'}
            className="fs-18 flex-shrink-0"
          />
        )}
        <div className="fs-13">{typeof notice === 'string' ? notice : notice.message}</div>
      </Alert>
    ));

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={
        <div className="d-flex align-items-center gap-2">
          {icon && <IconifyIcon icon={icon} className={`fs-20 text-${variant}`} />}
          <span>{title}</span>
        </div>
      }
      size="lg"
      guideId={guideId}
      showSubmit={true}
      submitLabel={submitLabel}
      submitVariant={variant}
      submitIcon={submitIcon}
      onSubmit={handleConfirm}
      submitting={submitting}
      submitDisabled={
        submitting ||
        !selectedRows.length ||
        Boolean(commentField?.required && !comment.trim())
      }
    >
      <div className="d-flex flex-column gap-3">
        {submitError && (
          <Alert variant="danger" className="mb-0 py-2 fs-13">
            {submitError}
          </Alert>
        )}

        {typeof intro === 'function' ? intro(selectedRows) : intro}
        {noticeAlert}

        <div>
          {previewTitle && (
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h6 className="mb-0 fs-13 fw-semibold text-body-emphasis">{previewTitle}</h6>
            </div>
          )}
          <div className="table-responsive border rounded" style={{ maxHeight: previewMaxHeight }}>
            <Table hover size="sm" className="mb-0 align-middle">
              <thead className="bg-body-tertiary sticky-top">
                <tr>
                  <th style={{ width: 35 }}>#</th>
                  {previewColumns.map((col) => (
                    <th
                      key={col.key}
                      style={col.headerStyle}
                      className={col.headerClassName}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedRows.map((row, idx) => (
                  <tr key={rowKey(row, idx)}>
                    <td className="text-muted fs-12">{idx + 1}</td>
                    {previewColumns.map((col) => (
                      <td key={col.key} className={col.cellClassName}>
                        {col.render(row, idx)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </div>

        {commentField && (
          <Form.Group {...guideAnchor(commentField.anchor)}>
            <Form.Label className="fw-semibold fs-13">
              {commentField.label}{' '}
              {commentField.required ? (
                <span className="text-danger">*</span>
              ) : (
                <small className="text-muted fw-normal">(Optional)</small>
              )}
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={commentField.rows ?? 3}
              placeholder={commentField.placeholder}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (commentError) setCommentError('');
              }}
              isInvalid={Boolean(commentError)}
              disabled={submitting}
            />
            {commentError && (
              <Form.Control.Feedback type="invalid">{commentError}</Form.Control.Feedback>
            )}
          </Form.Group>
        )}
      </div>
    </AppModal>
  );
};

export default BulkActionModal;
