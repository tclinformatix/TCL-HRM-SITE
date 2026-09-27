'use client'

import { Badge, Modal } from 'react-bootstrap'
import 'react-quill/dist/quill.snow.css'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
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
    <Modal show={show} onHide={onHide} size="lg" centered scrollable>
      <Modal.Header closeButton className="border-bottom">
        <Modal.Title className="d-flex align-items-center flex-wrap gap-2 fs-16">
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
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <div
          className="bg-light p-3 rounded border text-break ql-editor fs-13"
          dangerouslySetInnerHTML={{
            __html: savedText ? sanitizeHtml(savedText) : '<span class="text-muted">No terms &amp; conditions specified.</span>',
          }}
        />
      </Modal.Body>
    </Modal>
  )
}

export default PurchaseOrderTermsModal
