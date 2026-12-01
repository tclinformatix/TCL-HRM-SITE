'use client';

import React, { useState, useRef, useId } from 'react';
import { Card, Collapse } from 'react-bootstrap';
import { IconifyIcon } from '@/core';
import { useLayoutContext } from '@/context/useLayoutContext';
import { subAnchor } from '@/guidance/anchor';

const ApprovalWorkflowConfig = ({
    formData = {},
    onChange,
    readOnly = false,
    defaultCollapsed = true,
    className = '',
    guideId,
}) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';
    const uid = useId();

    const step1SwitchId = `${uid}-workflow-step1-line-manager`;
    const step1SkipId = `${uid}-workflow-skip-step1`;
    const step2SwitchId = `${uid}-workflow-step2-dept-lead`;
    const step2SkipId = `${uid}-workflow-skip-step2`;

    const cardRef = useRef(null);
    const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

    const isLineManagerActive = Boolean(formData.is_line_manager_first_signatory);
    const skipLineManager = Boolean(formData.skip_line_manager_if_in_signatory);
    const isDeptLeadActive = Boolean(formData.is_department_lead_first_signatory);
    const skipDeptLead = Boolean(formData.skip_department_lead_if_in_signatory);

    const handleToggle = (name, nextChecked) => {
        if (readOnly || !onChange) return;
        onChange({
            target: {
                name,
                type: 'checkbox',
                checked: nextChecked,
            },
        });
        if (name === 'is_line_manager_first_signatory' && !nextChecked && skipLineManager) {
            onChange({
                target: {
                    name: 'skip_line_manager_if_in_signatory',
                    type: 'checkbox',
                    checked: false,
                },
            });
        }
        if (name === 'is_department_lead_first_signatory' && !nextChecked && skipDeptLead) {
            onChange({
                target: {
                    name: 'skip_department_lead_if_in_signatory',
                    type: 'checkbox',
                    checked: false,
                },
            });
        }
    };

    const handleEntered = () => {
        if (cardRef.current) {
            cardRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }
    };

    return (
        <Card
            ref={cardRef}
            {...subAnchor(guideId, 'field.approval_workflow')}
            className={`approval-workflow-wrapper border shadow-none mb-3 overflow-hidden bg-body ${className}`}
            style={{
                borderColor: 'var(--bs-border-color)',
                scrollMarginTop: '85px',
            }}
        >
            {/* Direct Cursor Styling & Mobile Responsive Padding */}
            <style>{`
                .approval-workflow-wrapper input[type="checkbox"],
                .approval-workflow-wrapper .form-check-input,
                .approval-workflow-wrapper .form-check,
                .approval-workflow-wrapper .form-switch {
                    cursor: ${readOnly ? 'default' : 'pointer'} !important;
                }
                .approval-workflow-header {
                    padding: 14px 20px;
                    background-color: var(--bs-tertiary-bg);
                }
                .approval-workflow-body {
                    padding: 20px 22px;
                }
                @media (max-width: 575.98px) {
                    .approval-workflow-header {
                        padding: 12px 14px !important;
                    }
                    .approval-workflow-body {
                        padding: 14px 12px !important;
                    }
                    .approval-workflow-step {
                        gap: 10px !important;
                        padding-bottom: 14px !important;
                    }
                    .approval-workflow-step-card {
                        padding: 12px 14px !important;
                    }
                }
            `}</style>

            {/* ---------------- Card Header (Collapsible Accordion Trigger) ---------------- */}
            <button
                type="button"
                aria-expanded={!isCollapsed}
                className="approval-workflow-header w-100 text-start d-flex align-items-center justify-content-between gap-2 gap-sm-3"
                style={{
                    border: 'none',
                    borderBottom: !isCollapsed
                        ? '1px solid var(--bs-border-color)'
                        : 'none',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.15s ease',
                }}
                onClick={() => setIsCollapsed((prev) => !prev)}
            >
                <span className="d-flex align-items-center flex-grow-1 min-w-0" style={{ gap: '14px' }}>
                    <span
                        className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                            width: 38,
                            height: 38,
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
                            color: isDark ? '#94a3b8' : '#475569',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                        }}
                    >
                        <IconifyIcon icon="solar:shield-check-broken" className="fs-20" />
                    </span>
                    <span className="d-block min-w-0">
                        <span
                            className="d-block text-truncate"
                            style={{
                                fontSize: '15px',
                                fontWeight: 600,
                                color: isDark ? '#f8fafc' : '#1e293b',
                            }}
                        >
                            Approval Workflow Configuration
                        </span>
                        <span
                            className="fs-12 d-none d-sm-block text-muted"
                            style={{ marginTop: '2px' }}
                        >
                            Configure multi-level approval hierarchy and skip conditions for leave requests
                        </span>
                    </span>
                </span>

                <span className="d-flex align-items-center ms-auto flex-shrink-0" style={{ gap: '12px' }}>
                    <span
                        className="rounded-pill d-none d-sm-inline-flex align-items-center fs-11 fw-medium"
                        style={{
                            padding: '4px 10px',
                            gap: '6px',
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9',
                            color: isDark ? '#cbd5e1' : '#64748b',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e2e8f0',
                        }}
                    >
                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-14" />
                        <span>Multi-Level Hierarchy</span>
                    </span>

                    <span
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        aria-hidden="true"
                        style={{
                            width: 32,
                            height: 32,
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)',
                            color: isDark ? '#94a3b8' : '#64748b',
                            transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                            transition: 'transform 0.25s ease',
                        }}
                    >
                        <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-16" />
                    </span>
                </span>
            </button>

            {/* ---------------- Collapsible Card Body ---------------- */}
            <Collapse in={!isCollapsed} onEntered={handleEntered}>
                <div>
                    <div className="approval-workflow-body">
                        <div className="position-relative">
                            {/* ================= STEP 1: LINE MANAGER ================= */}
                            <div className="approval-workflow-step d-flex position-relative" style={{ gap: '20px', paddingBottom: '22px' }}>
                                {/* Stepper Node & Connector Line */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                                            color: isLineManagerActive ? (isDark ? '#f8fafc' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b'),
                                            border: isLineManagerActive
                                                ? (isDark ? '2px solid rgba(255, 255, 255, 0.3)' : '2px solid #64748b')
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1'),
                                        }}
                                    >
                                        <span>1</span>
                                    </div>
                                    <div
                                        className="flex-grow-1"
                                        style={{
                                            width: 2,
                                            minHeight: 48,
                                            margin: '8px auto',
                                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
                                        }}
                                    />
                                </div>

                                {/* Step 1 Card Content */}
                                <div className="flex-grow-1 min-w-0">
                                    <div
                                        className="approval-workflow-step-card rounded-3 border bg-body-tertiary"
                                        style={{
                                            padding: '20px 22px',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
                                                        color: isDark ? '#94a3b8' : '#64748b',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:user-hand-up-broken" className="fs-20" />
                                                </div>
                                                <div>
                                                    <span
                                                        className="d-block"
                                                        style={{
                                                            fontSize: '14px',
                                                            fontWeight: 600,
                                                            color: isDark ? '#f8fafc' : '#1e293b',
                                                        }}
                                                    >
                                                        Line Manager Approval
                                                    </span>
                                                    <span
                                                        className="fs-12 d-block text-muted"
                                                        style={{ marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        First level review & recommendation before reaching higher authorities
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center ms-auto ms-sm-0 flex-shrink-0"
                                                style={{ gap: '12px' }}
                                            >
                                                <label
                                                    htmlFor={step1SwitchId}
                                                    className="fs-12 fw-medium user-select-none text-muted mb-0"
                                                    style={{
                                                        cursor: readOnly ? 'default' : 'pointer',
                                                    }}
                                                >
                                                    {isLineManagerActive ? 'Included in Flow' : 'Disabled'}
                                                </label>
                                                <div className="form-check form-switch mb-0 p-0 d-flex align-items-center">
                                                    <input
                                                        type="checkbox"
                                                        role="switch"
                                                        id={step1SwitchId}
                                                        {...subAnchor(guideId, 'field.is_line_manager_first_signatory')}
                                                        checked={isLineManagerActive}
                                                        onChange={(e) => {
                                                            handleToggle('is_line_manager_first_signatory', e.target.checked);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{
                                                            width: '2.4em',
                                                            height: '1.25em',
                                                            cursor: readOnly ? 'default' : 'pointer',
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Step 1 Skip Condition Widget */}
                                        {isLineManagerActive && (
                                            <div
                                                className="rounded-2 border d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap"
                                                style={{
                                                    marginTop: '16px',
                                                    padding: '12px 18px',
                                                    gap: '14px',
                                                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f1f5f9',
                                                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                                                }}
                                            >
                                                <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                    <div
                                                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
                                                            color: isDark ? '#94a3b8' : '#64748b',
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:bell-bing-bold" className="fs-16" />
                                                    </div>
                                                    <div>
                                                        <span
                                                            className="d-block"
                                                            style={{
                                                                fontSize: '13px',
                                                                fontWeight: 600,
                                                                color: isDark ? '#f1f5f9' : '#334155',
                                                            }}
                                                        >
                                                            Skip if Line Manager is also a Signatory
                                                        </span>
                                                        <span
                                                            className="fs-12 d-block text-muted"
                                                            style={{ marginTop: '2px' }}
                                                        >
                                                            Avoid redundant reviews when the line manager is already in the signatory list
                                                        </span>
                                                    </div>
                                                </div>

                                                <div
                                                    className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                                    style={{ gap: '8px' }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id={step1SkipId}
                                                        {...subAnchor(guideId, 'field.skip_line_manager_if_in_signatory')}
                                                        checked={skipLineManager}
                                                        onChange={(e) => {
                                                            handleToggle('skip_line_manager_if_in_signatory', e.target.checked);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{ cursor: readOnly ? 'default' : 'pointer' }}
                                                    />
                                                    <label
                                                        htmlFor={step1SkipId}
                                                        className="fs-12 fw-medium ms-1 user-select-none mb-0"
                                                        style={{
                                                            color: isDark ? '#cbd5e1' : '#475569',
                                                            cursor: readOnly ? 'default' : 'pointer',
                                                        }}
                                                    >
                                                        {skipLineManager ? 'Skip Enabled' : 'Do Not Skip'}
                                                    </label>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* ================= STEP 2: DEPARTMENT LEAD ================= */}
                            <div className="approval-workflow-step d-flex position-relative" style={{ gap: '20px', paddingBottom: '22px' }}>
                                {/* Stepper Node & Connector Line */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                                            color: isDeptLeadActive ? (isDark ? '#f8fafc' : '#1e293b') : (isDark ? '#94a3b8' : '#64748b'),
                                            border: isDeptLeadActive
                                                ? (isDark ? '2px solid rgba(255, 255, 255, 0.3)' : '2px solid #64748b')
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1'),
                                        }}
                                    >
                                        <span>2</span>
                                    </div>
                                    <div
                                        className="flex-grow-1"
                                        style={{
                                            width: 2,
                                            minHeight: 48,
                                            margin: '8px auto',
                                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
                                        }}
                                    />
                                </div>

                                {/* Step 2 Card Content */}
                                <div className="flex-grow-1 min-w-0">
                                    <div
                                        className="approval-workflow-step-card rounded-3 border bg-body-tertiary"
                                        style={{
                                            padding: '20px 22px',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
                                                        color: isDark ? '#94a3b8' : '#64748b',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-20" />
                                                </div>
                                                <div>
                                                    <span
                                                        className="d-block"
                                                        style={{
                                                            fontSize: '14px',
                                                            fontWeight: 600,
                                                            color: isDark ? '#f8fafc' : '#1e293b',
                                                        }}
                                                    >
                                                        Department Lead Approval
                                                    </span>
                                                    <span
                                                        className="fs-12 d-block text-muted"
                                                        style={{ marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        Second level departmental recommendation before final sanction
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center ms-auto ms-sm-0 flex-shrink-0"
                                                style={{ gap: '12px' }}
                                            >
                                                <label
                                                    htmlFor={step2SwitchId}
                                                    className="fs-12 fw-medium user-select-none text-muted mb-0"
                                                    style={{
                                                        cursor: readOnly ? 'default' : 'pointer',
                                                    }}
                                                >
                                                    {isDeptLeadActive ? 'Included in Flow' : 'Disabled'}
                                                </label>
                                                <div className="form-check form-switch mb-0 p-0 d-flex align-items-center">
                                                    <input
                                                        type="checkbox"
                                                        role="switch"
                                                        id={step2SwitchId}
                                                        {...subAnchor(guideId, 'field.is_department_lead_first_signatory')}
                                                        checked={isDeptLeadActive}
                                                        onChange={(e) => {
                                                            handleToggle('is_department_lead_first_signatory', e.target.checked);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{
                                                            width: '2.4em',
                                                            height: '1.25em',
                                                            cursor: readOnly ? 'default' : 'pointer',
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Step 2 Skip Condition Widget */}
                                        {isDeptLeadActive && (
                                            <div
                                                className="rounded-2 border d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap"
                                                style={{
                                                    marginTop: '16px',
                                                    padding: '12px 18px',
                                                    gap: '14px',
                                                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#f1f5f9',
                                                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                                                }}
                                            >
                                                <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                    <div
                                                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
                                                            color: isDark ? '#94a3b8' : '#64748b',
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:bell-bing-bold" className="fs-16" />
                                                    </div>
                                                    <div>
                                                        <span
                                                            className="d-block"
                                                            style={{
                                                                fontSize: '13px',
                                                                fontWeight: 600,
                                                                color: isDark ? '#f1f5f9' : '#334155',
                                                            }}
                                                        >
                                                            Skip if Department Lead is also a Signatory
                                                        </span>
                                                        <span
                                                            className="fs-12 d-block text-muted"
                                                            style={{ marginTop: '2px' }}
                                                        >
                                                            Avoid redundant reviews when the department head is in the signatory list
                                                        </span>
                                                    </div>
                                                </div>

                                                <div
                                                    className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                                    style={{ gap: '8px' }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id={step2SkipId}
                                                        {...subAnchor(guideId, 'field.skip_department_lead_if_in_signatory')}
                                                        checked={skipDeptLead}
                                                        onChange={(e) => {
                                                            handleToggle('skip_department_lead_if_in_signatory', e.target.checked);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{ cursor: readOnly ? 'default' : 'pointer' }}
                                                    />
                                                    <label
                                                        htmlFor={step2SkipId}
                                                        className="fs-12 fw-medium ms-1 user-select-none mb-0"
                                                        style={{
                                                            color: isDark ? '#cbd5e1' : '#475569',
                                                            cursor: readOnly ? 'default' : 'pointer',
                                                        }}
                                                    >
                                                        {skipDeptLead ? 'Skip Enabled' : 'Do Not Skip'}
                                                    </label>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* ================= STEP 3: SIGNATORIES ================= */}
                            <div className="approval-workflow-step d-flex" style={{ gap: '20px' }}>
                                {/* Stepper Node */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: isDark ? '#1e293b' : '#f1f5f9',
                                            color: isDark ? '#94a3b8' : '#64748b',
                                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                                        }}
                                    >
                                        <span>3</span>
                                    </div>
                                </div>

                                {/* Step 3 Card Content */}
                                <div className="flex-grow-1 min-w-0">
                                    <div
                                        className="approval-workflow-step-card rounded-3 border bg-body-tertiary"
                                        style={{
                                            padding: '20px 22px',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0',
                                                        color: isDark ? '#94a3b8' : '#64748b',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:pen-new-square-broken" className="fs-20" />
                                                </div>
                                                <div>
                                                    <div className="d-flex align-items-center flex-wrap" style={{ gap: '8px' }}>
                                                        <span
                                                            className="d-block"
                                                            style={{
                                                                fontSize: '14px',
                                                                fontWeight: 600,
                                                                color: isDark ? '#f8fafc' : '#1e293b',
                                                            }}
                                                        >
                                                            Signatories Final Sanction
                                                        </span>
                                                        <span
                                                            className="rounded-1 fs-10 fw-bold text-uppercase"
                                                            style={{
                                                                padding: '2px 8px',
                                                                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                                                                color: isDark ? '#e2e8f0' : '#475569',
                                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                                                                letterSpacing: '0.04em',
                                                            }}
                                                        >
                                                            Mandatory
                                                        </span>
                                                    </div>
                                                    <span
                                                        className="fs-12 d-block text-muted"
                                                        style={{ marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        Final approval will be executed by designated company signatories configured in HRM
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center fs-12 fw-medium ms-auto ms-sm-0 flex-shrink-0 text-muted"
                                                style={{ gap: '6px' }}
                                            >
                                                <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-15" />
                                                <span>Always Enforced</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* ================= FLOW SUMMARY BANNER ================= */}
                        <div
                            className="rounded-3 border"
                            style={{
                                marginTop: '24px',
                                padding: '18px 22px',
                                backgroundColor: isDark ? '#1e293b' : '#f8fafc',
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                            }}
                        >
                            <div className="d-flex align-items-center justify-content-between flex-wrap" style={{ gap: '10px', marginBottom: '14px' }}>
                                <div className="d-flex align-items-center text-body-emphasis" style={{ gap: '8px' }}>
                                    <IconifyIcon icon="solar:diagram-up-broken" className="fs-18 flex-shrink-0 text-muted" />
                                    <span
                                        style={{
                                            fontSize: '13px',
                                            fontWeight: 600,
                                            color: isDark ? '#f8fafc' : '#1e293b',
                                        }}
                                    >
                                        Live Approval Flow Hierarchy
                                    </span>
                                </div>
                                <span className="fs-11 font-monospace text-muted">
                                    Sequential Routing
                                </span>
                            </div>

                            <div
                                className="d-flex flex-wrap align-items-center"
                                style={{ gap: '12px 10px', paddingTop: '2px', paddingBottom: '2px' }}
                            >
                                {/* 1. Employee Request */}
                                <div
                                    className="rounded-2 fw-medium fs-12 d-inline-flex align-items-center"
                                    style={{
                                        padding: '6px 14px',
                                        gap: '6px',
                                        backgroundColor: isDark ? '#26344f' : '#e2e8f0',
                                        color: isDark ? '#f1f5f9' : '#1e293b',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                                    }}
                                >
                                    <IconifyIcon icon="solar:user-bold" className="fs-14" />
                                    <span>Employee Request</span>
                                </div>

                                <IconifyIcon
                                    icon="solar:alt-arrow-right-linear"
                                    className="fs-15"
                                    style={{ color: isDark ? '#64748b' : '#94a3b8' }}
                                />

                                {/* 2. Line Manager (if active) */}
                                {isLineManagerActive && (
                                    <>
                                        <div
                                            className="rounded-2 fw-medium fs-12 d-inline-flex align-items-center"
                                            style={{
                                                padding: '6px 14px',
                                                gap: '6px',
                                                backgroundColor: isDark ? '#26344f' : '#e2e8f0',
                                                color: isDark ? '#f1f5f9' : '#1e293b',
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                                            }}
                                        >
                                            <IconifyIcon icon="solar:user-hand-up-bold" className="fs-14" />
                                            <span>Line Manager</span>
                                            {skipLineManager && (
                                                <span
                                                    className="fw-semibold d-inline-flex align-items-center ms-1"
                                                    style={{
                                                        padding: '1px 5px',
                                                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#cbd5e1',
                                                        color: isDark ? '#e2e8f0' : '#334155',
                                                        borderRadius: '3px',
                                                        fontSize: '9px',
                                                        lineHeight: 1.2,
                                                    }}
                                                >
                                                    Skip⚡
                                                </span>
                                            )}
                                        </div>
                                        <IconifyIcon
                                            icon="solar:alt-arrow-right-linear"
                                            className="fs-15"
                                            style={{ color: isDark ? '#64748b' : '#94a3b8' }}
                                        />
                                    </>
                                )}

                                {/* 3. Department Lead (if active) */}
                                {isDeptLeadActive && (
                                    <>
                                        <div
                                            className="rounded-2 fw-medium fs-12 d-inline-flex align-items-center"
                                            style={{
                                                padding: '6px 14px',
                                                gap: '6px',
                                                backgroundColor: isDark ? '#26344f' : '#e2e8f0',
                                                color: isDark ? '#f1f5f9' : '#1e293b',
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                                            }}
                                        >
                                            <IconifyIcon icon="solar:buildings-2-bold" className="fs-14" />
                                            <span>Department Lead</span>
                                            {skipDeptLead && (
                                                <span
                                                    className="fw-semibold d-inline-flex align-items-center ms-1"
                                                    style={{
                                                        padding: '1px 5px',
                                                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#cbd5e1',
                                                        color: isDark ? '#e2e8f0' : '#334155',
                                                        borderRadius: '3px',
                                                        fontSize: '9px',
                                                        lineHeight: 1.2,
                                                    }}
                                                >
                                                    Skip⚡
                                                </span>
                                            )}
                                        </div>
                                        <IconifyIcon
                                            icon="solar:alt-arrow-right-linear"
                                            className="fs-15"
                                            style={{ color: isDark ? '#64748b' : '#94a3b8' }}
                                        />
                                    </>
                                )}

                                {/* 4. Signatories */}
                                <div
                                    className="rounded-2 fw-medium fs-12 d-inline-flex align-items-center"
                                    style={{
                                        padding: '6px 14px',
                                        gap: '6px',
                                        backgroundColor: isDark ? '#26344f' : '#e2e8f0',
                                        color: isDark ? '#f1f5f9' : '#1e293b',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-new-square-bold" className="fs-14" />
                                    <span>Signatories</span>
                                </div>

                                <IconifyIcon
                                    icon="solar:alt-arrow-right-linear"
                                    className="fs-15"
                                    style={{ color: isDark ? '#64748b' : '#94a3b8' }}
                                />

                                {/* 5. Approved */}
                                <div
                                    className="rounded-2 fw-medium fs-12 d-inline-flex align-items-center"
                                    style={{
                                        padding: '6px 14px',
                                        gap: '6px',
                                        backgroundColor: isDark ? '#26344f' : '#e2e8f0',
                                        color: isDark ? '#f1f5f9' : '#1e293b',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #cbd5e1',
                                    }}
                                >
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-14 text-success" />
                                    <span>Approved</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Collapse>
        </Card>
    );
};

export default ApprovalWorkflowConfig;
