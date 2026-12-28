'use client';

import React from 'react';
import { Col } from 'react-bootstrap';
import { DocumentDownloadButton, RHFFileInput } from '@/core';
import { DOCUMENT_ACCEPT } from './supportingDocument';

/**
 * Optional supporting document, for HR's salary increment and appraisal forms.
 * `currentUrl` is the saved document when editing; choosing a file replaces it.
 */
export default function DocumentField({ currentUrl = null }) {
  return (
    <Col md={12}>
      {currentUrl && (
        <div className="mb-2">
          <span className="form-label fs-13 fw-semibold d-block">Current Document</span>
          <DocumentDownloadButton fileUrl={currentUrl} label="Download Current Document" />
        </div>
      )}
      <RHFFileInput
        name="document"
        label={currentUrl ? 'Replace Document (Optional)' : 'Supporting Document (Optional)'}
        accept={DOCUMENT_ACCEPT}
        helperText={`${
          currentUrl ? 'Choose a file only to replace the current one. ' : ''
        }PDF, DOC, DOCX, JPG or PNG, up to 10MB.`}
      />
    </Col>
  );
}
