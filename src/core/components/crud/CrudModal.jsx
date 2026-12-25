'use client';

import React from 'react';
import { FormProvider } from 'react-hook-form';
import AppModal from '@/components/ui/AppModal';
import { showToast } from '@/utils/toast';

/**
 * Universal CrudModal integrated with React Hook Form and AppModal
 *
 * @param {object} props
 * @param {boolean} props.show - Visible state
 * @param {Function} props.onHide - Close modal callback
 * @param {string} props.title - Modal header title
 * @param {string} [props.size='lg'] - Modal size ('sm', 'md', 'lg', 'xl')
 * @param {object} props.form - React Hook Form instance from useForm()
 * @param {Function} props.onSubmit - Validated submission callback (receives form values)
 * @param {boolean} [props.submitting=false] - Submission pending state
 * @param {string} [props.submitLabel='Save'] - Text on the submit button
 * @param {string} [props.cancelLabel='Cancel'] - Text on the cancel button
 * @param {React.ReactNode} props.children - Form fields
 */
export function CrudModal({
  show,
  onHide,
  title,
  size = 'lg',
  form,
  onSubmit,
  submitting = false,
  submitLabel = 'Save',
  cancelLabel = 'Cancel',
  submitDisabled = false,
  children,
  guideId,
  titleIcon: _titleIcon,
  ...rest
}) {
  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
    if (!form || typeof form.handleSubmit !== 'function') {
      onSubmit?.();
      return;
    }

    const onInvalid = (errors) => {
      // Find the first error message and display via toast
      const findFirstError = (errObj) => {
        if (!errObj || typeof errObj !== 'object') return null;
        if (errObj.message && typeof errObj.message === 'string') return errObj.message;
        for (const key of Object.keys(errObj)) {
          const found = findFirstError(errObj[key]);
          if (found) return found;
        }
        return null;
      };

      const msg = findFirstError(errors);
      if (msg) {
        showToast(msg, 'danger');
      }
    };

    try {
      return form.handleSubmit(onSubmit, onInvalid)(e);
    } catch (err) {
      const issues = err?.errors || err?.issues;
      if (Array.isArray(issues) && issues.length > 0) {
        showToast(issues[0]?.message || 'Please check the form for errors.', 'danger');
      } else if (err?.message) {
        showToast(err.message, 'danger');
      }
    }
  };

  // AppModal already wraps modalBody + modalFooter inside a <Form onSubmit={handleSubmit} noValidate>,
  // so avoid rendering a nested <form> inside <form>.
  const content = form ? <FormProvider {...form}>{children}</FormProvider> : children;

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={title}
      size={size}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel={submitting ? 'Saving...' : submitLabel}
      cancelLabel={cancelLabel}
      submitDisabled={submitDisabled || submitting}
      guideId={guideId}
      {...rest}
    >
      {content}
    </AppModal>
  );
}

export default CrudModal;
