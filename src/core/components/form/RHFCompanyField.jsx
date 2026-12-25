'use client';

import React, { useMemo, useRef, useEffect } from 'react';
import { Col } from 'react-bootstrap';
import { useFormContext } from 'react-hook-form';
import RHFDropdown from './RHFDropdown';
import { useCompanySolver } from '../../hooks/useCompanySolver';
import { guideAnchor as buildGuideAnchor } from '@/guidance/anchor';

/**
 * Universal RHF Company Field
 *
 * Encapsulates company selection in Create mode and immutable banner display in Edit mode.
 * Automatically resolves single-company vs multi-company context:
 * - In Create mode: Renders RHFDropdown with autoHideIfSingle and autoSelectSingle.
 *   When single company, collapses completely without creating any column gutter/gap.
 * - In Edit mode: Renders the immutable banner only if the user has multiple companies.
 *   If the user has only 1 company, it automatically hides itself to save modal space.
 *
 * @param {object} props
 * @param {string} [props.name='company'] - Field name in React Hook Form
 * @param {boolean} [props.isEdit=false] - Whether in Edit mode
 * @param {object} [props.record] - Active record object for Edit mode
 * @param {string} [props.companyName] - Optional override for display company name
 * @param {Function} [props.utilsApi] - Function returning /utils/ (used by company solver)
 * @param {Array} [props.companies] - Pre-supplied companies list
 * @param {string} [props.label='Company'] - Label for banner / input
 * @param {string} [props.message='Company cannot be changed after creation'] - Subtext in edit mode
 * @param {boolean} [props.wrapCol=true] - Whether to wrap in Bootstrap <Col>
 * @param {number|object} [props.col=12] - Col span
 * @param {string} [props.colClassName] - Col class names
 * @param {boolean} [props.required=true] - Required indicator in create mode
 */
export default function RHFCompanyField({
  name = 'company',
  isEdit = false,
  record = null,
  companyName: propCompanyName,
  utilsApi,
  companies: propCompanies,
  label = 'Company',
  message = 'Company cannot be changed after creation',
  wrapCol = true,
  col = 12,
  colClassName = '',
  required = true,
  autoHideIfSingle = true,
  autoSelectSingle = true,
  onValueChange,
  resetFieldsOnChange,
  'data-guide': dataGuide,
  guideId,
  ...rest
}) {
  const guideAttr = dataGuide || guideId ? { 'data-guide': dataGuide || guideId } : {};
  const form = useFormContext();
  const hiddenContainerRef = useRef(null);

  // 1. Solve companies list to detect single vs multi-company context
  const { companies, companyId } = useCompanySolver({
    utilsApi,
    companies: propCompanies,
    setValue: form?.setValue,
    name,
    autoSelectSingle,
    enabled: true,
  });

  // 1b. Re-sync resolved company if a parent modal calls form.reset({ company: '' }) on open
  // without fighting an explicit user clear (which marks the field dirty).
  const currentFormValue = form?.watch ? form.watch(name) : undefined;
  const isFieldDirty = Boolean(form?.getFieldState?.(name)?.isDirty);

  useEffect(() => {
    if (!form?.setValue) return;
    if (companyId && !currentFormValue && !isFieldDirty) {
      form.setValue(name, companyId, { shouldValidate: false, shouldDirty: false });
    }
  }, [companyId, currentFormValue, isFieldDirty, form, name]);

  const hasMultipleCompanies = Boolean(companies && companies.length > 1);

  // 2. Intelligently collapse parent container (e.g. outer <Col> or wrapper) when hidden
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const el = hiddenContainerRef.current;
    if (!el) return;

    const parent = el.parentElement;
    if (parent && (!hasMultipleCompanies || (isEdit && !hasMultipleCompanies))) {
      const visibleSiblings = Array.from(parent.children).filter(
        (child) => child !== el && child.tagName !== 'SCRIPT' && child.style.display !== 'none'
      );
      if (visibleSiblings.length === 0) {
        const prevDisplay = parent.style.display;
        parent.style.display = 'none';
        return () => {
          parent.style.display = prevDisplay;
        };
      }
    }
  }, [hasMultipleCompanies, isEdit]);

  // 3. Resolve display company name in Edit mode (supports both ERP company_name and HRM name)
  const resolvedCompanyName = useMemo(() => {
    if (propCompanyName) return propCompanyName;
    if (record) {
      const fromRecord =
        record?.company_details?.company_name ||
        record?.company_details?.name ||
        record?.company_name ||
        (typeof record?.company === 'object'
          ? record.company?.company_name || record.company?.name || record.company?.label
          : '') ||
        '';
      if (fromRecord) return fromRecord;
    }
    const formVal = currentFormValue || form?.getValues?.(name);
    if (formVal && Array.isArray(companies)) {
      const match = companies.find((c) => String(c.id) === String(formVal));
      if (match) return match.company_name || match.name || match.label;
    }
    return record?.company ? `Company #${record.company}` : '';
  }, [propCompanyName, record, currentFormValue, form, name, companies]);

  // 4. EDIT MODE RENDERING
  if (isEdit) {
    // If user has only 1 company, hide the banner completely without leaving any layout gap
    if (!hasMultipleCompanies) {
      return <div ref={hiddenContainerRef} style={{ display: 'none' }} />;
    }

    const bannerContent = (
      <div className="p-3 border rounded bg-light-subtle d-flex align-items-center justify-content-between">
        <div>
          <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
            {label}
          </span>
          <span className="fw-bold text-body fs-14">
            {resolvedCompanyName || `Company #${record?.company || ''}`}
          </span>
        </div>
        {message && (
          <span className="text-muted fs-12 fst-italic">
            {message}
          </span>
        )}
      </div>
    );

    if (!wrapCol) {
      return Object.keys(guideAttr).length > 0 ? <div {...guideAttr}>{bannerContent}</div> : bannerContent;
    }

    const colProps = typeof col === 'object' && col !== null ? col : { md: col };
    return (
      <Col {...colProps} className={colClassName} {...guideAttr}>
        {bannerContent}
      </Col>
    );
  }

  // 5. CREATE MODE RENDERING (RHFDropdown with type="company")
  const dropdownElement = (
    <RHFDropdown
      name={name}
      type="company"
      label={label}
      required={required}
      utilsApi={utilsApi}
      options={propCompanies}
      autoHideIfSingle={autoHideIfSingle}
      autoSelectSingle={autoSelectSingle}
      onValueChange={onValueChange}
      resetFieldsOnChange={resetFieldsOnChange}
      {...rest}
    />
  );

  // If single company and autoHideIfSingle is active, do not render a layout column
  const isHiddenSingle =
    autoHideIfSingle && !hasMultipleCompanies && Boolean(!propCompanies || propCompanies.length <= 1);

  if (isHiddenSingle) {
    return (
      <div ref={hiddenContainerRef} style={{ display: 'none' }} {...guideAttr}>
        {dropdownElement}
      </div>
    );
  }

  if (!wrapCol) {
    return Object.keys(guideAttr).length > 0 ? <div {...guideAttr}>{dropdownElement}</div> : dropdownElement;
  }

  const colProps = typeof col === 'object' && col !== null ? col : { md: col };
  return (
    <Col {...colProps} className={colClassName} {...guideAttr}>
      {dropdownElement}
    </Col>
  );
}
