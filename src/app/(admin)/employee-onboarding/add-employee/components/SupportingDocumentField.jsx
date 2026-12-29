'use client';

import React, { useEffect, useRef } from 'react';
import { Form } from 'react-bootstrap';

/**
 * Optional supporting document of a wizard step. The file itself lives in the wizard;
 * the input is cleared when the wizard drops it (a skipped step).
 */
export default function SupportingDocumentField({
  id,
  label,
  hint = '',
  file = null,
  onChange,
  disabled = false,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!file && inputRef.current) inputRef.current.value = '';
  }, [file]);

  return (
    <div className="mb-2">
      <label htmlFor={id} className="form-label fw-semibold text-body fs-13">
        {label}
      </label>
      <Form.Control
        ref={inputRef}
        id={id}
        type="file"
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
        onChange={(event) => onChange?.(event.target.files?.[0] || null)}
        disabled={disabled}
      />
      <Form.Text className="text-muted fs-11 mt-1 d-block">
        {hint ? `${hint} ` : ''}PDF, DOC, or image files (Max 10MB)
      </Form.Text>
    </div>
  );
}
