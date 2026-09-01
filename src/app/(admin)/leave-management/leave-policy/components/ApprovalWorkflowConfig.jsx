'use client';

import React, { useState } from 'react';
import { Card, Collapse, Badge } from 'react-bootstrap';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { useLayoutContext } from '@/context/useLayoutContext';

const ApprovalWorkflowConfig = ({
    formData = {},
    onChange,
    readOnly = false,
    defaultCollapsed = true,
    className = '',
}) => {
    const { theme } = useLayoutContext();
    const isDark = theme === 'dark';

    const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);

    const isLineManagerActive = Boolean(formData.is_line_manager_first_signatory);
    const skipLineManager = Boolean(formData.skip_line_manager_if_in_signatory);
    const isDeptLeadActive = Boolean(formData.is_department_lead_first_signatory);
    const skipDeptLead = Boolean(formData.skip_department_lead_if_in_signatory);

    const handleToggle = (name, currentValue) => {
        if (readOnly || !onChange) return;
        onChange({
            target: {
                name,
                type: 'checkbox',
                checked: !currentValue,
            },
        });
    };

    return (
        <Card
            className={`approval-workflow-wrapper border shadow-none mb-3 overflow-hidden ${className}`}
            style={{
                backgroundColor: isDark ? '#141c2e' : '#ffffff',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
            }}
        >
            {/* Direct Cursor Styling for native checkbox/switch elements */}
            <style>{`
                .approval-workflow-wrapper input[type="checkbox"],
                .approval-workflow-wrapper .form-check-input,
                .approval-workflow-wrapper .form-check,
                .approval-workflow-wrapper .form-switch {
                    cursor: ${readOnly ? 'default' : 'pointer'} !important;
                }
            `}</style>

            {/* ---------------- Card Header (Collapsible Accordion Trigger) ---------------- */}
            <div
                className={`d-flex align-items-center justify-content-between gap-3 ${!isCollapsed ? 'border-bottom' : ''}`}
                style={{
                    padding: '16px 24px',
                    backgroundColor: isDark ? '#1a233a' : '#f8fafc',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.15s ease',
                }}
                onClick={() => setIsCollapsed((prev) => !prev)}
            >
                <div className="d-flex align-items-center flex-grow-1 min-w-0" style={{ gap: '14px' }}>
                    <div
                        className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                            width: 38,
                            height: 38,
                            backgroundColor: isDark ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)',
                            color: isDark ? '#60a5fa' : '#2563eb',
                        }}
                    >
                        <IconifyIcon icon="solar:shield-check-broken" className="fs-20" />
                    </div>
                    <div className="min-w-0">
                        <span
                            className="fw-bold fs-14 d-block text-truncate"
                            style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                        >
                            Approval Workflow Configuration
                        </span>
                        <span
                            className="fs-12 d-none d-sm-block"
                            style={{ color: isDark ? '#94a3b8' : '#64748b', marginTop: '2px' }}
                        >
                            Configure multi-level approval hierarchy and skip conditions for leave requests
                        </span>
                    </div>
                </div>

                <div className="d-flex align-items-center ms-auto flex-shrink-0" style={{ gap: '12px' }}>
                    <Badge
                        bg="primary-subtle"
                        className="text-primary border border-primary-subtle fs-11 px-2.5 py-1.5 fw-semibold d-none d-sm-inline-flex align-items-center"
                        style={{ gap: '6px' }}
                    >
                        <IconifyIcon icon="solar:layers-minimalistic-broken" className="fs-14" />
                        <span>Multi-Level Hierarchy</span>
                    </Badge>

                    <div
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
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
                    </div>
                </div>
            </div>

            {/* ---------------- Collapsible Card Body ---------------- */}
            <Collapse in={!isCollapsed}>
                <div>
                    <div style={{ padding: '26px 24px' }}>
                        <div className="position-relative">
                            {/* ================= STEP 1: LINE MANAGER ================= */}
                            <div className="d-flex position-relative" style={{ gap: '20px', paddingBottom: '22px' }}>
                                {/* Stepper Node & Connector Line */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: isLineManagerActive
                                                ? '#2563eb'
                                                : (isDark ? '#1e293b' : '#f1f5f9'),
                                            color: isLineManagerActive ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b'),
                                            border: isLineManagerActive
                                                ? '2px solid #3b82f6'
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #cbd5e1'),
                                        }}
                                    >
                                        {isLineManagerActive ? (
                                            <IconifyIcon icon="solar:user-check-bold" className="fs-16" />
                                        ) : (
                                            <span>1</span>
                                        )}
                                    </div>
                                    <div
                                        className="flex-grow-1"
                                        style={{
                                            width: 2,
                                            minHeight: 48,
                                            margin: '8px auto',
                                            backgroundColor: isLineManagerActive
                                                ? (isDark ? '#3b82f6' : '#93c5fd')
                                                : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0'),
                                        }}
                                    />
                                </div>

                                {/* Step 1 Card Content */}
                                <div className="flex-grow-1">
                                    <div
                                        className="rounded-3 border"
                                        style={{
                                            padding: '20px 22px',
                                            backgroundColor: isLineManagerActive
                                                ? (isDark ? 'rgba(37, 99, 235, 0.12)' : '#eff6ff')
                                                : (isDark ? '#1e293b' : '#f8fafc'),
                                            borderColor: isLineManagerActive
                                                ? (isDark ? 'rgba(59, 130, 246, 0.4)' : '#bfdbfe')
                                                : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'),
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isLineManagerActive
                                                            ? (isDark ? 'rgba(59, 130, 246, 0.25)' : '#dbeafe')
                                                            : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0'),
                                                        color: isLineManagerActive ? '#3b82f6' : '#64748b',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:user-hand-up-broken" className="fs-20" />
                                                </div>
                                                <div>
                                                    <span
                                                        className="fw-bold fs-14 d-block"
                                                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                                                    >
                                                        Line Manager Approval
                                                    </span>
                                                    <span
                                                        className="fs-12 d-block"
                                                        style={{ color: isDark ? '#94a3b8' : '#64748b', marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        First level review & recommendation before reaching higher authorities
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center ms-auto ms-sm-0 flex-shrink-0"
                                                style={{ gap: '12px', cursor: readOnly ? 'default' : 'pointer' }}
                                                onClick={() => handleToggle('is_line_manager_first_signatory', isLineManagerActive)}
                                            >
                                                <span
                                                    className="fs-12 fw-semibold user-select-none"
                                                    style={{
                                                        color: isLineManagerActive ? '#3b82f6' : (isDark ? '#94a3b8' : '#64748b'),
                                                        cursor: readOnly ? 'default' : 'pointer',
                                                    }}
                                                >
                                                    {isLineManagerActive ? 'Included in Flow' : 'Disabled'}
                                                </span>
                                                <div className="form-check form-switch mb-0 p-0 d-flex align-items-center" style={{ cursor: readOnly ? 'default' : 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        role="switch"
                                                        id="workflow-step1-line-manager"
                                                        checked={isLineManagerActive}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleToggle('is_line_manager_first_signatory', isLineManagerActive);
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
                                                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#fffbeb',
                                                    borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
                                                }}
                                            >
                                                <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                    <div
                                                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
                                                            color: '#d97706',
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:bell-bing-bold" className="fs-16" />
                                                    </div>
                                                    <div>
                                                        <span
                                                            className="fw-bold fs-13 d-block"
                                                            style={{ color: isDark ? '#fef3c7' : '#92400e' }}
                                                        >
                                                            Skip if Line Manager is also a Signatory
                                                        </span>
                                                        <span
                                                            className="fs-12 d-block"
                                                            style={{ color: isDark ? '#e2e8f0' : '#b45309', marginTop: '2px' }}
                                                        >
                                                            Avoid redundant reviews when the line manager is already in the signatory list
                                                        </span>
                                                    </div>
                                                </div>

                                                <div
                                                    className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                                    style={{ gap: '8px', cursor: readOnly ? 'default' : 'pointer' }}
                                                    onClick={() => handleToggle('skip_line_manager_if_in_signatory', skipLineManager)}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id="workflow-skip-step1"
                                                        checked={skipLineManager}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleToggle('skip_line_manager_if_in_signatory', skipLineManager);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{ cursor: readOnly ? 'default' : 'pointer' }}
                                                    />
                                                    <label
                                                        htmlFor="workflow-skip-step1"
                                                        className="fs-12 fw-bold ms-1 user-select-none mb-0"
                                                        style={{
                                                            color: skipLineManager ? '#d97706' : (isDark ? '#94a3b8' : '#64748b'),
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
                            <div className="d-flex position-relative" style={{ gap: '20px', paddingBottom: '22px' }}>
                                {/* Stepper Node & Connector Line */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: isDeptLeadActive
                                                ? '#16a34a'
                                                : (isDark ? '#1e293b' : '#f1f5f9'),
                                            color: isDeptLeadActive ? '#ffffff' : (isDark ? '#94a3b8' : '#64748b'),
                                            border: isDeptLeadActive
                                                ? '2px solid #22c55e'
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #cbd5e1'),
                                        }}
                                    >
                                        {isDeptLeadActive ? (
                                            <IconifyIcon icon="solar:users-group-two-rounded-bold" className="fs-16" />
                                        ) : (
                                            <span>2</span>
                                        )}
                                    </div>
                                    <div
                                        className="flex-grow-1"
                                        style={{
                                            width: 2,
                                            minHeight: 48,
                                            margin: '8px auto',
                                            backgroundColor: isDeptLeadActive
                                                ? (isDark ? '#22c55e' : '#bbf7d0')
                                                : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0'),
                                        }}
                                    />
                                </div>

                                {/* Step 2 Card Content */}
                                <div className="flex-grow-1">
                                    <div
                                        className="rounded-3 border"
                                        style={{
                                            padding: '20px 22px',
                                            backgroundColor: isDeptLeadActive
                                                ? (isDark ? 'rgba(22, 163, 74, 0.12)' : '#f0fdf4')
                                                : (isDark ? '#1e293b' : '#f8fafc'),
                                            borderColor: isDeptLeadActive
                                                ? (isDark ? 'rgba(34, 197, 94, 0.4)' : '#bbf7d0')
                                                : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'),
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isDeptLeadActive
                                                            ? (isDark ? 'rgba(34, 197, 94, 0.25)' : '#dcfce7')
                                                            : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#e2e8f0'),
                                                        color: isDeptLeadActive ? '#16a34a' : '#64748b',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:buildings-2-broken" className="fs-20" />
                                                </div>
                                                <div>
                                                    <span
                                                        className="fw-bold fs-14 d-block"
                                                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                                                    >
                                                        Department Lead Approval
                                                    </span>
                                                    <span
                                                        className="fs-12 d-block"
                                                        style={{ color: isDark ? '#94a3b8' : '#64748b', marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        Second level departmental recommendation before final sanction
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center ms-auto ms-sm-0 flex-shrink-0"
                                                style={{ gap: '12px', cursor: readOnly ? 'default' : 'pointer' }}
                                                onClick={() => handleToggle('is_department_lead_first_signatory', isDeptLeadActive)}
                                            >
                                                <span
                                                    className="fs-12 fw-semibold user-select-none"
                                                    style={{
                                                        color: isDeptLeadActive ? '#16a34a' : (isDark ? '#94a3b8' : '#64748b'),
                                                        cursor: readOnly ? 'default' : 'pointer',
                                                    }}
                                                >
                                                    {isDeptLeadActive ? 'Included in Flow' : 'Disabled'}
                                                </span>
                                                <div className="form-check form-switch mb-0 p-0 d-flex align-items-center" style={{ cursor: readOnly ? 'default' : 'pointer' }}>
                                                    <input
                                                        type="checkbox"
                                                        role="switch"
                                                        id="workflow-step2-dept-lead"
                                                        checked={isDeptLeadActive}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleToggle('is_department_lead_first_signatory', isDeptLeadActive);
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
                                                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#fffbeb',
                                                    borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#fde68a',
                                                }}
                                            >
                                                <div className="d-flex align-items-center" style={{ gap: '12px' }}>
                                                    <div
                                                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
                                                            color: '#d97706',
                                                        }}
                                                    >
                                                        <IconifyIcon icon="solar:bell-bing-bold" className="fs-16" />
                                                    </div>
                                                    <div>
                                                        <span
                                                            className="fw-bold fs-13 d-block"
                                                            style={{ color: isDark ? '#fef3c7' : '#92400e' }}
                                                        >
                                                            Skip if Department Lead is also a Signatory
                                                        </span>
                                                        <span
                                                            className="fs-12 d-block"
                                                            style={{ color: isDark ? '#e2e8f0' : '#b45309', marginTop: '2px' }}
                                                        >
                                                            Avoid redundant reviews when the department head is in the signatory list
                                                        </span>
                                                    </div>
                                                </div>

                                                <div
                                                    className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                                    style={{ gap: '8px', cursor: readOnly ? 'default' : 'pointer' }}
                                                    onClick={() => handleToggle('skip_department_lead_if_in_signatory', skipDeptLead)}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        id="workflow-skip-step2"
                                                        checked={skipDeptLead}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleToggle('skip_department_lead_if_in_signatory', skipDeptLead);
                                                        }}
                                                        disabled={readOnly}
                                                        className="form-check-input m-0"
                                                        style={{ cursor: readOnly ? 'default' : 'pointer' }}
                                                    />
                                                    <label
                                                        htmlFor="workflow-skip-step2"
                                                        className="fs-12 fw-bold ms-1 user-select-none mb-0"
                                                        style={{
                                                            color: skipDeptLead ? '#d97706' : (isDark ? '#94a3b8' : '#64748b'),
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
                            <div className="d-flex" style={{ gap: '20px' }}>
                                {/* Stepper Node */}
                                <div className="d-flex flex-column align-items-center flex-shrink-0" style={{ width: 36, minWidth: 36, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fs-12 fw-bold"
                                        style={{
                                            width: 32,
                                            height: 32,
                                            backgroundColor: '#0891b2',
                                            color: '#ffffff',
                                            border: '2px solid #06b6d4',
                                        }}
                                    >
                                        <IconifyIcon icon="solar:pen-new-square-bold" className="fs-16" />
                                    </div>
                                </div>

                                {/* Step 3 Card Content */}
                                <div className="flex-grow-1">
                                    <div
                                        className="rounded-3 border"
                                        style={{
                                            padding: '20px 22px',
                                            backgroundColor: isDark ? 'rgba(8, 145, 178, 0.12)' : '#f0fdfa',
                                            borderColor: isDark ? 'rgba(6, 182, 212, 0.4)' : '#99f6e4',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between flex-wrap flex-sm-nowrap" style={{ gap: '16px' }}>
                                            <div className="d-flex align-items-center" style={{ gap: '14px' }}>
                                                <div
                                                    className="rounded-2 d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 40,
                                                        height: 40,
                                                        backgroundColor: isDark ? 'rgba(6, 182, 212, 0.25)' : '#ccfbf1',
                                                        color: '#0891b2',
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-20" />
                                                </div>
                                                <div>
                                                    <div className="d-flex align-items-center flex-wrap" style={{ gap: '8px' }}>
                                                        <span
                                                            className="fw-bold fs-14"
                                                            style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                                                        >
                                                            Signatories Final Sanction
                                                        </span>
                                                        <Badge
                                                            bg="info-subtle"
                                                            className="text-info border border-info-subtle fs-10 px-2 py-0.5 fw-bold text-uppercase"
                                                        >
                                                            Mandatory
                                                        </Badge>
                                                    </div>
                                                    <span
                                                        className="fs-12 d-block"
                                                        style={{ color: isDark ? '#94a3b8' : '#64748b', marginTop: '3px', lineHeight: 1.4 }}
                                                    >
                                                        Final approval will be executed by designated company signatories configured in HRM
                                                    </span>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center fs-12 fw-semibold ms-auto ms-sm-0 flex-shrink-0"
                                                style={{ gap: '6px', color: isDark ? '#38bdf8' : '#0891b2' }}
                                            >
                                                <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="fs-16" />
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
                                <div className="d-flex align-items-center" style={{ gap: '8px', color: isDark ? '#38bdf8' : '#0284c7' }}>
                                    <IconifyIcon icon="solar:diagram-up-broken" className="fs-18 flex-shrink-0" />
                                    <span className="fs-13 fw-bold">Live Approval Flow Hierarchy</span>
                                </div>
                                <span className="fs-11 font-monospace" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                                    Sequential Routing
                                </span>
                            </div>

                            <div
                                className="d-flex flex-wrap align-items-center"
                                style={{ gap: '12px 10px', paddingTop: '2px', paddingBottom: '2px' }}
                            >
                                {/* 1. Employee Request */}
                                <div
                                    className="rounded-2 fw-semibold fs-12 d-inline-flex align-items-center shadow-none"
                                    style={{
                                        padding: '7px 14px',
                                        gap: '6px',
                                        backgroundColor: '#2563eb',
                                        color: '#ffffff',
                                    }}
                                >
                                    <IconifyIcon icon="solar:user-bold" className="fs-15" />
                                    <span>Employee Request</span>
                                </div>

                                <IconifyIcon
                                    icon="solar:alt-arrow-right-linear"
                                    className="fs-15"
                                    style={{ color: isDark ? '#94a3b8' : '#64748b', opacity: 0.8 }}
                                />

                                {/* 2. Line Manager (if active) */}
                                {isLineManagerActive && (
                                    <>
                                        <div
                                            className="rounded-2 fw-semibold fs-12 d-inline-flex align-items-center shadow-none"
                                            style={{
                                                padding: '7px 14px',
                                                gap: '6px',
                                                backgroundColor: '#2563eb',
                                                color: '#ffffff',
                                            }}
                                        >
                                            <IconifyIcon icon="solar:user-hand-up-bold" className="fs-15" />
                                            <span>Line Manager</span>
                                            {skipLineManager && (
                                                <span
                                                    className="fw-bold d-inline-flex align-items-center"
                                                    style={{
                                                        marginLeft: '6px',
                                                        padding: '2px 6px',
                                                        backgroundColor: '#fef08a',
                                                        color: '#713f12',
                                                        borderRadius: '4px',
                                                        fontSize: '10px',
                                                        lineHeight: 1,
                                                        gap: '2px',
                                                    }}
                                                >
                                                    <span>Skip</span>
                                                    <span>⚡</span>
                                                </span>
                                            )}
                                        </div>
                                        <IconifyIcon
                                            icon="solar:alt-arrow-right-linear"
                                            className="fs-15"
                                            style={{ color: isDark ? '#94a3b8' : '#64748b', opacity: 0.8 }}
                                        />
                                    </>
                                )}

                                {/* 3. Department Lead (if active) */}
                                {isDeptLeadActive && (
                                    <>
                                        <div
                                            className="rounded-2 fw-semibold fs-12 d-inline-flex align-items-center shadow-none"
                                            style={{
                                                padding: '7px 14px',
                                                gap: '6px',
                                                backgroundColor: '#16a34a',
                                                color: '#ffffff',
                                            }}
                                        >
                                            <IconifyIcon icon="solar:buildings-2-bold" className="fs-15" />
                                            <span>Department Lead</span>
                                            {skipDeptLead && (
                                                <span
                                                    className="fw-bold d-inline-flex align-items-center"
                                                    style={{
                                                        marginLeft: '6px',
                                                        padding: '2px 6px',
                                                        backgroundColor: '#fef08a',
                                                        color: '#713f12',
                                                        borderRadius: '4px',
                                                        fontSize: '10px',
                                                        lineHeight: 1,
                                                        gap: '2px',
                                                    }}
                                                >
                                                    <span>Skip</span>
                                                    <span>⚡</span>
                                                </span>
                                            )}
                                        </div>
                                        <IconifyIcon
                                            icon="solar:alt-arrow-right-linear"
                                            className="fs-15"
                                            style={{ color: isDark ? '#94a3b8' : '#64748b', opacity: 0.8 }}
                                        />
                                    </>
                                )}

                                {/* 4. Signatories */}
                                <div
                                    className="rounded-2 fw-semibold fs-12 d-inline-flex align-items-center shadow-none"
                                    style={{
                                        padding: '7px 14px',
                                        gap: '6px',
                                        backgroundColor: '#0891b2',
                                        color: '#ffffff',
                                    }}
                                >
                                    <IconifyIcon icon="solar:pen-new-square-bold" className="fs-15" />
                                    <span>Signatories</span>
                                </div>

                                <IconifyIcon
                                    icon="solar:alt-arrow-right-linear"
                                    className="fs-15"
                                    style={{ color: isDark ? '#94a3b8' : '#64748b', opacity: 0.8 }}
                                />

                                {/* 5. Approved */}
                                <div
                                    className="rounded-2 fw-semibold fs-12 d-inline-flex align-items-center shadow-none"
                                    style={{
                                        padding: '7px 14px',
                                        gap: '6px',
                                        backgroundColor: '#16a34a',
                                        color: '#ffffff',
                                    }}
                                >
                                    <IconifyIcon icon="solar:check-circle-bold" className="fs-15" />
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
