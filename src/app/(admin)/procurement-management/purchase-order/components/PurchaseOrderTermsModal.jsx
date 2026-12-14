'use client'

import { Badge } from 'react-bootstrap'
import 'react-quill/dist/quill.snow.css'

import { AppModal, IconifyIcon } from '@/core'
import { sanitizeHtml } from '@/utils/sanitizeHtml'

/**
 * Read-only Terms & Conditions view, surfaced from a link on the Overview card
 * instead of a section that is always visible on the page.
 */
const PurchaseOrderTermsModal = ({ show, onHide, record }) => {
  const templateTitle = record?.terms_and_conditions_title
  const templateBody = record?.terms_and_conditions_template_text
  const savedText = record?.terms_and_conditions_text
  const hasDrifted = Boolean(templateTitle && templateBody && savedText && templateBody !== savedText)

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      scrollable
      title={
        <span className="d-flex align-items-center flex-wrap gap-2 fs-16">
          <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-20" />
          <span>Terms &amp; Conditions</span>
          {templateTitle && (
            <Badge bg="light" text="dark" className="fw-normal border">
              {templateTitle}
            </Badge>
          )}
          {hasDrifted && (
            <Badge bg="warning" className="fw-semibold">
              Modified from template
            </Badge>
          )}
        </span>
      }
    >
      <div
        className="bg-light p-3 rounded border text-break ql-editor fs-13"
        dangerouslySetInnerHTML={{
          __html: savedText
            ? sanitizeHtml(savedText)
            : '<span class="text-muted">No terms &amp; conditions specified.</span>',
        }}
      />
    </AppModal>
  )
}

export default PurchaseOrderTermsModal
