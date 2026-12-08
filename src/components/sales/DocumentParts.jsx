'use client';

import { useEffect, useState } from 'react';
import { Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

/**
 * Legacy reason-prompt confirm dialog retained temporarily for untouched
 * Phase 5.8 / 6.3 / 7.1 callers (`production-*`, `collections`, `revenue/RunsTab`).
 * All Phase 5.6–5.7 Sales modules use declarative `CrudDetailsPage` `requiresReason` / `WorkflowActionModal`.
 */
export const ReasonModal = ({
  show,
  onHide,
  title,
  message,
  submitLabel = 'Confirm',
  variant = 'danger',
  onSubmit,
  choices,
  choiceLabel,
  reasonRequired = true,
}) => {
  const [reason, setReason] = useState('');
  const [choice, setChoice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (show) {
      setReason('');
      setChoice('');
    }
  }, [show]);

  const submit = async () => {
    if (choices && !choice) return;
    if (reasonRequired && !reason.trim()) return;
    setBusy(true);
    try {
      await onSubmit({ reason: reason.trim(), choice });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={title}
      size="md"
      onSubmit={submit}
      submitLabel={submitLabel}
      submitVariant={variant}
      submitting={busy}
      submitDisabled={
        (choices && !choice) || (reasonRequired && !reason.trim())
      }
    >
      {message && <p className="fs-13 text-muted">{message}</p>}
      {choices && (
        <Form.Group className="mb-2">
          <Form.Label className="fs-12 fw-semibold">
            {choiceLabel} <span className="text-danger">*</span>
          </Form.Label>
          <UniversalSearchableDropdown
            options={choices}
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
            showIcon={false}
          />
        </Form.Group>
      )}
      <Form.Group>
        <Form.Label className="fs-12 fw-semibold">
          {choices ? 'Remarks' : 'Reason'}{' '}
          {reasonRequired && <span className="text-danger">*</span>}
        </Form.Label>
        <Form.Control
          as="textarea"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Form.Group>
    </AppModal>
  );
};
