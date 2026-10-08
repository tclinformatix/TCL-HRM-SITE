'use client';

import React from 'react';
import { FormProvider } from 'react-hook-form';
import AppModal from '@/components/ui/AppModal';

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
    return form.handleSubmit(onSubmit)(e);
  };

  const content = form ? (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit} noValidate>
        {children}
      </form>
    </FormProvider>
  ) : (
    <form onSubmit={handleSubmit} noValidate>
      {children}
    </form>
  );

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
