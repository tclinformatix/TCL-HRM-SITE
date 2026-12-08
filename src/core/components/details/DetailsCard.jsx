import React, { useState } from 'react';
import { Card, CardBody, CardHeader, Col, Row, Form, Collapse } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';
import StatusBadge from '@/components/ui/StatusBadge';
import AppBadge from '@/components/ui/AppBadge';
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';
import { guideAnchor as makeGuideAnchor } from '@/guidance/anchor';

/**
 * DetailsField Component
 * Standardizes a single metadata field (label/value) inside a details page.
 * Supports smart auto-formatting via `type`:
 * - 'date': formatted with formatDateText
 * - 'currency': formatted with formatCurrency (৳)
 * - 'code': monospace font
 * - 'status': rendered with StatusBadge
 * - 'badge': soft AppBadge
 * - 'textBlock': pre-wrapped multiline text block
 * - 'download': interactive DocumentDownloadButton
 */
export const DetailsField = ({
  label,
  value,
  type,
  status_display,
  variant,
  xl = 3,
  lg = 4,
  md,
  sm = 6,
  xs,
  fontMonospace = false,
  fwSemibold = true,
  className = '',
  badgeBg = 'info',
  badgeClass = '',
  fileName,
  buttonLabel,
  placeholder,
  children,
}) => {
  const isMonospace = fontMonospace || type === 'code' || type === 'currency';

  const renderContent = () => {
    if (children) return children;
    if (value === null || value === undefined || value === '') {
      if (type === 'download' || type === 'file') {
        return <span className="text-muted fs-12">{placeholder || 'No document attached'}</span>;
      }
      return <span className="text-muted fs-12">{placeholder || '—'}</span>;
    }

    switch (type) {
      case 'date':
        return formatDateText(value);
      case 'currency':
        return formatCurrency(value);
      case 'status':
        return <StatusBadge value={value} status_display={status_display} variant={variant} />;
      case 'badge':
        return (
          <AppBadge variant={badgeBg || 'primary'} size="sm" className={badgeClass || ''}>
            {value}
          </AppBadge>
        );
      case 'textBlock':

        return (
          <div style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }} className="text-body fs-13">
            {value}
          </div>
        );
      case 'download':
      case 'file':
        return (
          <DocumentDownloadButton
            fileUrl={value}
            fileName={fileName}
            label={buttonLabel || 'Download Document'}
          />
        );
      case 'code':
      default:
        return value;
    }
  };

  const content = renderContent();
  const isDirectElement = React.isValidElement(content);

  const valueClass = [
    'text-body-emphasis',
    'fs-13',
    'text-break',
    'd-block',
    fwSemibold ? 'fw-semibold' : '',
    isMonospace ? 'font-monospace' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Col xl={xl} lg={lg} md={md} sm={sm} xs={xs} className={`min-w-0 ${className}`.trim()}>
      <span className="text-dark fs-12 mb-1 d-block select-none fw-semibold">{label}</span>
      {isDirectElement ? content : <span className={valueClass}>{content}</span>}
    </Col>
  );
};

/**
 * DetailsFormField Component
 * Standardizes form inputs (labels, layout, required indicators) in edit details mode.
 */
export const DetailsFormField = ({
  label,
  required = false,
  xl = 3,
  lg = 4,
  md,
  sm = 6,
  xs,
  className = '',
  children,
  ...props
}) => {
  return (
    <Col xl={xl} lg={lg} md={md} sm={sm} xs={xs} className={className}>
      <Form.Group>
        {label && (
          <Form.Label className="text-dark fs-12 mb-1 select-none fw-semibold">
            {label} {required && <span className="text-danger">*</span>}
          </Form.Label>
        )}
        {children ? children : <Form.Control required={required} {...props} />}
      </Form.Group>
    </Col>
  );
};

/**
/**
 * Safely resolves a nested dot-delimited property path from an object.
 * e.g. resolvePropertyPath({ employee: { employee_id: '123' } }, 'employee.employee_id') => '123'
 */
export const resolvePropertyPath = (obj, path) => {
  if (!obj || !path) return undefined;
  if (typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, part) => (acc != null ? acc[part] : undefined), obj);
};

/**
 * Helper to determine if a section definition has visible content.
 * Returns false if:
 * - section.hidden is true (or evaluates to true if function)
 * - section uses declarative fields, but all fields are hidden (unless hideIfEmpty is explicitly false)
 * - section has no fields, children, or editContent (unless hideIfEmpty is false)
 */
export const isSectionVisible = (section, record) => {
  if (!section) return false;
  const isHidden = typeof section.hidden === 'function' ? section.hidden(record) : section.hidden;
  if (isHidden) return false;
  if (section.children || section.editContent) return true;
  if (section.hideIfEmpty === false) return true;
  if (Array.isArray(section.fields)) {
    return section.fields.some((f) => {
      if (!f) return false;
      const fHidden = typeof f.hidden === 'function' ? f.hidden(record) : f.hidden;
      return !fHidden;
    });
  }
  return true;
};

/**
 * DetailsCard Component (also aliased as DetailsSection)
 * Wraps details page spec sections with consistent card styling, icons, and layout.
 * Supports declarative `fields` config array or standard JSX `children`.
 */
export const DetailsCard = ({
  title,
  titleIcon,
  icon,
  titleTrailing,
  isEditing,
  fields,
  children,
  editContent,
  className = '',
  animationDelay,
  style,
  collapsible = true,
  defaultCollapsed = false,
  hidden = false,
  hideIfEmpty = true,
  record,
  guideId,
  guideAnchor: guideAnchorId,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(collapsible ? defaultCollapsed : false);
  const effectiveCollapsed = collapsible && !isEditing ? isCollapsed : false;

  const isHidden = typeof hidden === 'function' ? hidden(record) : hidden;
  const visibleFields = Array.isArray(fields)
    ? fields.filter((f) => {
        if (!f) return false;
        const fHidden = typeof f.hidden === 'function' ? f.hidden(record) : f.hidden;
        return !fHidden;
      })
    : [];
  const hasContent = Boolean(children || editContent || visibleFields.length > 0);

  if (isHidden || (!hasContent && hideIfEmpty !== false && Array.isArray(fields))) {
    return null;
  }

  const hasHeightClass = className.split(' ').some((c) => c.startsWith('h-'));
  const cardClass = [
    hasHeightClass ? '' : 'h-auto',
    'details-card-animated',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const cardStyle = {
    ...(animationDelay != null
      ? { animationDelay: typeof animationDelay === 'number' ? `${animationDelay}ms` : animationDelay }
      : {}),
    ...style,
  };

  const headerBorderClass = effectiveCollapsed ? '' : 'border-bottom';
  const resolvedIcon = titleIcon || icon;

  const cardBodyContent = isEditing ? (
    editContent
  ) : (
    <Row className="gy-2 gx-2 gy-sm-3 gx-sm-3">
      {Array.isArray(fields)
        ? visibleFields.map((f, idx) => {
            let val = f.value;
            if (val === undefined && f.key && record) {
              val = resolvePropertyPath(record, f.key);
            } else if (typeof val === 'function') {
              val = val(record);
            }
            const colNum = typeof f.col === 'number' ? f.col : undefined;
            const resolvedXl = f.xl ?? colNum;
            const resolvedLg = f.lg ?? colNum;
            const resolvedMd = f.md ?? (colNum !== undefined ? (colNum >= 12 ? 12 : Math.max(colNum, 6)) : undefined);
            const resolvedSm = f.sm ?? (colNum !== undefined ? (colNum >= 12 ? 12 : 6) : undefined);
            const resolvedXs = f.xs ?? (colNum !== undefined ? 12 : undefined);
            return (
              <DetailsField
                key={f.key || f.label || idx}
                label={f.label}
                value={val}
                type={f.type}
                status_display={f.status_display || f.statusDisplay}
                variant={f.variant || f.statusVariant}
                xl={resolvedXl}
                lg={resolvedLg}
                md={resolvedMd}
                sm={resolvedSm}
                xs={resolvedXs}
                fontMonospace={f.fontMonospace}
                fwSemibold={f.fwSemibold}
                className={f.className}
                badgeBg={f.badgeBg}
                badgeClass={f.badgeClass}
                fileName={f.fileName}
                buttonLabel={f.buttonLabel}
                placeholder={f.placeholder}
              >
                {f.render ? f.render(val, f) : f.children}
              </DetailsField>
            );
          })
        : children}
    </Row>
  );

  return (
    <Card
      className={cardClass}
      style={Object.keys(cardStyle).length > 0 ? cardStyle : undefined}
      {...makeGuideAnchor(guideAnchorId || guideId)}
    >
      <CardHeader
        className={`px-3 py-2 ${headerBorderClass} d-flex align-items-center justify-content-between flex-wrap gap-2 ${
          collapsible ? 'cursor-pointer select-none' : ''
        }`}
        onClick={collapsible ? () => setIsCollapsed((prev) => !prev) : undefined}
        aria-expanded={collapsible ? !effectiveCollapsed : undefined}
      >
        <div className="d-flex align-items-center gap-2 min-w-0">
          {resolvedIcon && <IconifyIcon icon={resolvedIcon} className="text-primary fs-18 flex-shrink-0" />}
          <h6 className="mb-0 fw-bold text-dark text-break">{title}</h6>
        </div>
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {titleTrailing && (
            <div onClick={collapsible ? (e) => e.stopPropagation() : undefined}>
              {titleTrailing}
            </div>
          )}
          {collapsible && (
            <IconifyIcon
              icon={effectiveCollapsed ? 'solar:alt-arrow-down-broken' : 'solar:alt-arrow-up-broken'}
              className="fs-16 text-muted"
            />
          )}
        </div>
      </CardHeader>
      {collapsible ? (
        <Collapse in={!effectiveCollapsed}>
          <div>
            <CardBody className="p-2 p-sm-3">{cardBodyContent}</CardBody>
          </div>
        </Collapse>
      ) : (
        <CardBody className="p-2 p-sm-3">{cardBodyContent}</CardBody>
      )}
    </Card>
  );
};

export const DetailsSection = DetailsCard;

/**
 * DetailsGrid Component
 * Standard grid renderer for an array of section definitions.
 * Automatically wraps each section in a responsive Col (defaulting to xl={12} full width).
 */
export const DetailsGrid = ({ sections = [], className = 'g-2 g-sm-3', record, children }) => {
  const visibleSections = sections.filter((s) => isSectionVisible(s, record));

  return (
    <Row className={className}>
      {visibleSections.map((section, idx) => (
        <Col
          key={section.key || section.title || idx}
          xl={section.xl ?? 12}
          lg={section.lg ?? 12}
          md={section.md ?? 12}
          sm={section.sm ?? 12}
          xs={section.xs}
          className={section.colClassName}
        >
          <DetailsCard record={record} {...section} />
        </Col>
      ))}
      {children}
    </Row>
  );
};

export default DetailsCard;
