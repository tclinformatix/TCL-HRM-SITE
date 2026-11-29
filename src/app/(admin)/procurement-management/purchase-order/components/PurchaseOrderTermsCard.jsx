'use client'

import { useState } from 'react'
import { Badge, Col, Form, Row } from 'react-bootstrap'
import dynamic from 'next/dynamic'
import 'react-quill/dist/quill.snow.css'

import AppButton from '@/components/ui/AppButton'
import DetailsCard from '@/components/details/DetailsCard'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import CreateTermsAndConditionsModal from '@/app/(admin)/procurement-management/terms-and-conditions/modals/CreateTermsAndConditionsModal'
import { termsAndConditionsApi } from '@/app/(admin)/procurement-management/terms-and-conditions/utils/termsAndConditionsApi'
import { sanitizeHtml } from '@/utils/sanitizeHtml'

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false })

const quillModules = {
  toolbar: [
    [{ header: [1, 2, false] }],
    ['bold', 'italic', 'underline', 'strike', 'blockquote'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['link', 'clean'],
  ],
}

/**
 * Terms & Conditions section of the PO detail page.
 *
 * Picking a template copies its body into the editor, which stays fully editable —
 * the PO keeps its own snapshot (`terms_and_conditions_text`), so edits never write
 * back to the shared template. When the snapshot diverges from the template body we
 * say so, otherwise a reader has no way to know the PO no longer matches the template.
 */
const PurchaseOrderTermsCard = ({
  record,
  isEditing,
  submitting = false,
  companyId,
  termsOptions = [],
  termsDropdown = {},
  termsTemplatesList = [],
  editTermsId,
  setEditTermsId,
  editTermsText,
  setEditTermsText,
  onTemplateCreated,
}) => {
  const { can: tcCan } = useModulePermissions('terms-and-conditions', ['create'])
  const createTemplateModal = useModal()
  const [creatingTemplate, setCreatingTemplate] = useState(false)

  const handleTemplateChange = (e, selectedOption) => {
    const val = e.target.value
    setEditTermsId(val)
    if (!val) {
      setEditTermsText('')
      return
    }
    const template = selectedOption || termsTemplatesList.find((t) => String(t.id) === String(val))
    if (template) {
      // The utils endpoint returns the body under `terms_and_conditions`.
      setEditTermsText(template.terms_and_conditions || '')
    }
  }

  const handleCreateTemplate = async (payload) => {
    setCreatingTemplate(true)
    try {
      const created = await termsAndConditionsApi.create(payload)
      const newTemplate = created?.data || created
      showToast('Terms & Conditions template created successfully.', 'success')
      createTemplateModal.hide()

      // Refresh the picker, then select the new template and load it into the editor.
      const refreshed = await onTemplateCreated?.()
      const match =
        (refreshed || []).find((t) => String(t.id) === String(newTemplate?.id)) || newTemplate

      if (match?.id) {
        setEditTermsId(String(match.id))
        setEditTermsText(match.terms_and_conditions || payload.terms_and_conditions || '')
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Terms & Conditions template.', 'danger')
    } finally {
      setCreatingTemplate(false)
    }
  }

  const templateTitle = record?.terms_and_conditions_title
  const templateBody = record?.terms_and_conditions_template_text
  const savedText = record?.terms_and_conditions_text
  const hasDrifted = Boolean(templateTitle && templateBody && savedText && templateBody !== savedText)

  return (
    <>
      <DetailsCard
        title={
          <span className="d-flex align-items-center flex-wrap gap-2">
            <IconifyIcon icon="solar:document-text-broken" className="text-primary fs-18" />
            <span>Terms &amp; Conditions</span>
            {!isEditing && templateTitle && (
              <Badge bg="light" text="dark" className="fw-normal border">
                {templateTitle}
              </Badge>
            )}
            {!isEditing && hasDrifted && (
              <Badge bg="warning" className="fw-semibold">
                Modified from template
              </Badge>
            )}
          </span>
        }
        isEditing={isEditing}
        editContent={
          <Row className="gy-3">
            <Col md={6}>
              <Form.Label className="text-muted fs-12 mb-1 select-none">
                Terms &amp; Conditions Template
              </Form.Label>
              <div className="d-flex align-items-start gap-2">
                <div className="flex-grow-1">
                  <UniversalSearchableDropdown
                    {...termsDropdown}
                    options={termsOptions}
                    value={editTermsId}
                    initialLabel={String(editTermsId) === String(record?.terms_and_conditions ?? '') ? record?.terms_and_conditions_title : null}
                    onChange={handleTemplateChange}
                    placeholder="Select template..."
                    showIcon={false}
                  />
                </div>
                {tcCan.create && (
                  <AppButton
                    variant="soft-primary"
                    size="sm"
                    onClick={createTemplateModal.show}
                    disabled={submitting}
                    icon="solar:add-square-broken"
                    title="Create a new template without leaving this page"
                    className="flex-shrink-0"
                  />
                )}
              </div>
            </Col>

            <Col xs={12}>
              <Form.Label className="text-muted fs-12 mb-1 select-none">
                Terms &amp; Conditions Text <span className="text-danger">*</span>
              </Form.Label>
              <div className="quill-editor-wrapper bg-white rounded border">
                <ReactQuill
                  theme="snow"
                  value={editTermsText}
                  onChange={setEditTermsText}
                  modules={quillModules}
                  placeholder="Enter terms and conditions text..."
                  readOnly={submitting}
                />
              </div>
              <small className="text-muted fs-12">
                Loading a template copies its text here. Edits apply to this purchase order only —
                the template itself is not changed.
              </small>
            </Col>
          </Row>
        }
      >
        <Col xs={12}>
          <div
            className="bg-light p-3 rounded border text-break ql-editor fs-13"
            dangerouslySetInnerHTML={{
              __html: savedText ? sanitizeHtml(savedText) : '<span class="text-muted">No terms &amp; conditions specified.</span>',
            }}
          />
        </Col>
      </DetailsCard>

      <CreateTermsAndConditionsModal
        show={createTemplateModal.open}
        onHide={createTemplateModal.hide}
        onSubmit={handleCreateTemplate}
        company={companyId}
        submitting={creatingTemplate}
      />

      <style jsx global>{`
        .quill-editor-wrapper .ql-toolbar {
          border: none;
          border-bottom: 1px solid #dee2e6;
        }
        .quill-editor-wrapper .ql-container {
          border: none;
        }
        .quill-editor-wrapper .ql-editor {
          min-height: 180px;
          max-height: 320px;
          font-size: 13px;
        }
      `}</style>
    </>
  )
}

export default PurchaseOrderTermsCard
