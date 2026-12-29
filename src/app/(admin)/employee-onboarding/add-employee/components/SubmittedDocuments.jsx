'use client';

import React from 'react';
import { Alert } from 'react-bootstrap';
import { AppButton, DocumentDownloadButton } from '@/core';

const labelOf = (request, document) => {
  const change = (request.changes || []).find((item) => item.index === document.operation_index);
  const field = change?.fields.find((item) => item.name === document.field_name);
  return field?.label || document.field_name;
};

/**
 * Edit & Resubmit: why the request was rejected, and the files it already has. They are
 * kept unless removed here or replaced by a new file in their step.
 */
export default function SubmittedDocuments({ request, removed, onChange }) {
  const documents = request?.documents || [];
  return (
    <Alert variant="warning" className="mb-3">
      <div className="fs-13">
        <strong>Rejected{request?.decided_by_name ? ` by ${request.decided_by_name}` : ''}:</strong>{' '}
        {request?.decision_comment || 'No reason was given.'}
      </div>
      {documents.length > 0 && (
        <div className="mt-2">
          <div className="fs-13 mb-1">
            Files already attached. Choose a new file in its step to replace one.
          </div>
          {documents.map((document) => {
            const isRemoved = removed.includes(document.id);
            return (
              <div key={document.id} className="d-flex align-items-center flex-wrap gap-2 py-1">
                <span
                  className={`fs-13 ${isRemoved ? 'text-decoration-line-through text-muted' : ''}`}
                >
                  {labelOf(request, document)}: {document.name}
                </span>
                {!isRemoved && (
                  <DocumentDownloadButton
                    fileUrl={document.url}
                    fileName={document.name}
                    label="Download"
                    size="xs"
                  />
                )}
                <AppButton
                  type="button"
                  size="xs"
                  variant={isRemoved ? 'outline-secondary' : 'outline-danger'}
                  onClick={() =>
                    onChange(
                      isRemoved
                        ? removed.filter((id) => id !== document.id)
                        : [...removed, document.id]
                    )
                  }
                >
                  {isRemoved ? 'Keep' : 'Remove'}
                </AppButton>
              </div>
            );
          })}
        </div>
      )}
    </Alert>
  );
}
