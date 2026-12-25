'use client';

import React from 'react';
import { Card, CardBody, CardHeader, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import CrudForm from './CrudForm';

/**
 * Declarative Form Card: CrudFormCard
 *
 * Wraps CrudForm inside a standard Card container.
 * Ideal for inline settings pages, details page edit tabs, and embedded form cards.
 *
 * @param {object} props
 * @param {string} [props.title] - Card header title
 * @param {string} [props.subtitle] - Card header subtitle
 * @param {string} [props.badge] - Card header badge text
 * @param {string} [props.badgeVariant='primary'] - Card header badge variant
 * @param {string} [props.titleIcon] - Header icon string
 * @param {React.ReactNode} [props.titleTrailing] - Header right element
 * @param {object} props.formConfig - Form configuration descriptor
 * @param {object} [props.record] - Record object for edit mode
 * @param {Function} props.onSubmit - Submission callback
 * @param {boolean} [props.submitting=false] - Submission pending state
 * @param {string} [props.submitLabel] - Submit button label
 * @param {string} [props.className=''] - Card class name
 * @param {string} [props.bodyClassName='p-3'] - Card body class name
 * @param {React.ReactNode} [props.children] - Additional content slot
 */
export default function CrudFormCard({
  title,
  subtitle,
  badge,
  badgeVariant = 'primary',
  titleIcon,
  titleTrailing,
  formConfig,
  record = null,
  isEdit,
  onSubmit,
  submitting = false,
  submitLabel,
  onCancel,
  cancelLabel,
  actions,
  form,
  rowClassName,
  guideId,
  beforeFields,
  afterFields,
  className = '',
  bodyClassName = 'p-3',
  children,
  ...rest
}) {
  return (
    <Card className={className} {...rest}>
      {(title || subtitle || titleIcon || titleTrailing || badge) && (
        <CardHeader className="py-2 border-bottom d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            {titleIcon && <IconifyIcon icon={titleIcon} className="text-primary fs-18" />}
            <div>
              <div className="d-flex align-items-center gap-2">
                {title && <h6 className="mb-0 fw-bold">{title}</h6>}
                {badge && <Badge bg={badgeVariant} className="fs-11">{badge}</Badge>}
              </div>
              {subtitle && <small className="text-muted d-block">{subtitle}</small>}
            </div>
          </div>
          {titleTrailing && <div>{titleTrailing}</div>}
        </CardHeader>
      )}
      <CardBody className={bodyClassName}>
        <CrudForm
          formConfig={formConfig}
          record={record}
          isEdit={isEdit}
          onSubmit={onSubmit}
          submitting={submitting}
          submitLabel={submitLabel}
          onCancel={onCancel}
          cancelLabel={cancelLabel}
          actions={actions}
          form={form}
          rowClassName={rowClassName}
          guideId={guideId}
          beforeFields={beforeFields}
          afterFields={afterFields}
        >
          {children}
        </CrudForm>
      </CardBody>
    </Card>
  );
}
