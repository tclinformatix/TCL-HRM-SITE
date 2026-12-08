'use client';

import React, { useState, useCallback, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Row, Col, Form } from 'react-bootstrap';
import 'react-quill/dist/quill.snow.css';
import {
  AppButton,
  DetailsCard,
  FEATURE_KEYS,
  IconifyIcon,
  PERMISSIONS,
  UniversalSearchableDropdown,
  handleFormError,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import CreateTermsAndConditionsModal from '@/app/(admin)/procurement-management/terms-and-conditions/modals/CreateTermsAndConditionsModal';
import { termsAndConditionsApi } from '@/app/(admin)/procurement-management/terms-and-conditions/utils/termsAndConditionsApi';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ color: [] }, { background: [] }],
    ['clean'],
  ],
};

const PurchaseOrderTermsCard = ({
  companyId,
  termsOptions = [],
  selectedTemplateId = '',
  termsText = '',
  isEditable = true,
  disabled = false,
  required = false,
  asCard = true,
  isInvalidTemplate = false,
  isInvalidText = false,
  templateError = '',
  textError = '',
  onTemplateChange,
  onTextChange,
  onTemplateCreated,
}) => {
  const { can: tcCan } = useFeaturePermissions(
    FEATURE_KEYS.TERMS_AND_CONDITIONS,
    [PERMISSIONS.CREATE]
  );
  const createTemplateModal = useModal();
  const [locallyCreated, setLocallyCreated] = useState([]);
  const [creatingTemplate, setCreatingTemplate] = useState(false);

  const mergedOptions = useMemo(() => {
    const base = Array.isArray(termsOptions) ? termsOptions : [];
    const extra = locallyCreated.filter(
      (item) => !base.some((b) => String(b.value) === String(item.value))
    );
    return [...extra, ...base];
  }, [termsOptions, locallyCreated]);

  const editable = Boolean(isEditable && !disabled);

  const handleCreated = useCallback(
    (created) => {
      if (!created?.id) return;
      const newOpt = {
        value: String(created.id),
        label: created.title || created.name || `Terms #${created.id}`,
        content: created.content || created.terms_and_conditions || '',
      };
      setLocallyCreated((prev) => [newOpt, ...prev]);
      onTemplateCreated?.(created);
      onTemplateChange?.(String(created.id), newOpt.content);
    },
    [onTemplateCreated, onTemplateChange]
  );

  const handleCreateTemplateSubmit = useCallback(
    async (payload, formArg) => {
      setCreatingTemplate(true);
      try {
        const res = await termsAndConditionsApi.create(payload);
        const created = res?.data || res;
        showToast(res?.message || 'Terms template created.', 'success');
        createTemplateModal.hide();
        handleCreated(created);
        return created;
      } catch (err) {
        handleFormError(err, formArg, 'Failed to create terms template.');
        throw err;
      } finally {
        setCreatingTemplate(false);
      }
    },
    [createTemplateModal, handleCreated]
  );

  const handleSelectChange = useCallback(
    (val) => {
      const nextId = val ? String(val) : '';
      const matched = mergedOptions.find(
        (opt) => String(opt.value) === nextId
      );
      onTemplateChange?.(nextId, matched?.content);
    },
    [mergedOptions, onTemplateChange]
  );

  const bodyContent = (
    <>
      <Row className="g-3">
        <Col md={12}>
          <Form.Group>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <Form.Label className="fw-semibold mb-0">
                Terms & Conditions Template{' '}
                {required && <span className="text-danger">*</span>}
              </Form.Label>
              {editable && tcCan?.create && companyId && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  onClick={() => createTemplateModal.show()}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                  New Template
                </AppButton>
              )}
            </div>
            <UniversalSearchableDropdown
              options={mergedOptions}
              value={selectedTemplateId ? String(selectedTemplateId) : ''}
              onChange={handleSelectChange}
              placeholder="Select a terms & conditions template..."
              disabled={!editable}
              isInvalid={isInvalidTemplate}
            />
            {templateError && (
              <div className="text-danger fs-12 mt-1">{templateError}</div>
            )}
            <Form.Text className="text-muted">
              Selecting a template populates the editable terms text below.
            </Form.Text>
          </Form.Group>
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label className="fw-semibold">
              Terms & Conditions Text{' '}
              {required && <span className="text-danger">*</span>}
            </Form.Label>
            {editable ? (
              <div
                className={`quill-editor-wrapper bg-white rounded border ${
                  isInvalidText ? 'border-danger' : ''
                }`}
              >
                <ReactQuill
                  theme="snow"
                  value={termsText || ''}
                  onChange={(html) => onTextChange?.(html)}
                  modules={QUILL_MODULES}
                  placeholder="Enter purchase order terms and conditions..."
                />
              </div>
            ) : (
              <div
                className="p-3 bg-light-subtle rounded border"
                style={{ minHeight: 100 }}
                dangerouslySetInnerHTML={{
                  __html:
                    termsText ||
                    '<span class="text-muted">No terms and conditions provided.</span>',
                }}
              />
            )}
            {textError && (
              <div className="text-danger fs-12 mt-1">{textError}</div>
            )}
          </Form.Group>
        </Col>
      </Row>

      <CreateTermsAndConditionsModal
        show={createTemplateModal.open}
        onHide={createTemplateModal.hide}
        company={companyId}
        submitting={creatingTemplate}
        onSubmit={handleCreateTemplateSubmit}
      />

      <style jsx global>{`
        .quill-editor-wrapper .ql-toolbar {
          border-top: none;
          border-left: none;
          border-right: none;
          border-bottom: 1px solid #dee2e6;
          background: #f8f9fa;
        }
        .quill-editor-wrapper .ql-container {
          border: none;
          min-height: 150px;
          font-size: 0.9rem;
        }
        .quill-editor-wrapper .ql-editor {
          min-height: 150px;
        }
      `}</style>
    </>
  );

  if (!asCard) {
    return bodyContent;
  }

  return (
    <Col xs={12}>
      <DetailsCard
        title="Terms & Conditions"
        icon="solar:document-text-broken"
        collapsible
      >
        {bodyContent}
      </DetailsCard>
    </Col>
  );
};

export default PurchaseOrderTermsCard;
