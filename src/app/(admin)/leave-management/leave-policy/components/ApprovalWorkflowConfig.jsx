'use client';

import React, { useState } from 'react';
import { Collapse } from 'react-bootstrap';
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
        <div
            className={`approval-workflow-wrapper rounded-3 overflow-hidden mb-3 ${className}`}
            style={{
                backgroundColor: isDark ? '#0b1329' : '#ffffff',
                border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #cbd5e1',
                boxShadow: isDark ? '0 8px 32px rgba(0, 0, 0, 0.35)' : '0 4px 20px rgba(0, 0, 0, 0.05)',
                transition: 'background-color 0.2s ease, border-color 0.2s ease',
            }}
        >
            {/* ---------------- Section Header (Clickable Accordion) ---------------- */}
            <div
                className={`d-flex align-items-center justify-content-between gap-3 ${!isCollapsed ? 'border-bottom' : ''}`}
                style={{
                    padding: '16px 24px',
                    backgroundColor: isDark ? '#111c3a' : '#f8fafc',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.15s ease',
                }}
                onClick={() => setIsCollapsed((prev) => !prev)}
            >
                <div className="d-flex align-items-center gap-3 flex-grow-1 min-w-0">
                    <div
                        className="rounded-3 d-flex align-items-center justify-content-center shadow-sm flex-shrink-0"
                        style={{
                            width: 40,
                            height: 40,
                            background: isDark
                                ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.35) 0%, rgba(37, 99, 235, 0.25) 100%)'
                                : 'linear-gradient(135deg, rgba(59, 130, 246, 0.15) 0%, rgba(37, 99, 235, 0.1) 100%)',
                            color: isDark ? '#60a5fa' : '#1d4ed8',
                            border: isDark ? '1px solid rgba(96, 165, 250, 0.4)' : '1px solid rgba(59, 130, 246, 0.3)',
                        }}
                    >
                        <IconifyIcon icon="solar:shield-check-bold" className="fs-20" />
                    </div>
                    <div className="min-w-0">
                        <div
                            className="fs-14 fw-bold text-truncate"
                            style={{ color: isDark ? '#ffffff' : '#0f172a', letterSpacing: '0.01em' }}
                        >
                            Approval Workflow Configuration
                        </div>
                        <div className="fs-12 mt-0.5" style={{ color: isDark ? '#94a3b8' : '#475569', fontWeight: 500 }}>
                            Configure multi-tier approval hierarchy and skip conditions for leave requests
                        </div>
                    </div>
                </div>

                <div className="d-flex align-items-center gap-2.5 ms-auto flex-shrink-0">
                    <div
                        className="px-3 py-1.5 rounded-pill d-none d-sm-inline-flex align-items-center fs-11 fw-bold"
                        style={{
                            gap: '8px',
                            backgroundColor: isDark ? 'rgba(6, 182, 212, 0.15)' : '#e0f2fe',
                            color: isDark ? '#22d3ee' : '#0369a1',
                            border: isDark ? '1px solid rgba(6, 182, 212, 0.35)' : '1px solid #7dd3fc',
                        }}
                    >
                        <IconifyIcon icon="solar:layers-minimalistic-bold" className="fs-14 me-1" />
                        <span>Multi-Level Routing</span>
                    </div>

                    <div
                        className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                            width: 34,
                            height: 34,
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
                            color: isDark ? '#94a3b8' : '#475569',
                            transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                            transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                        }}
                    >
                        <IconifyIcon icon="solar:alt-arrow-down-linear" className="fs-18" />
                    </div>
                </div>
            </div>

            {/* ---------------- Collapsible Stepper Body ---------------- */}
            <Collapse in={!isCollapsed}>
                <div>
                    <div style={{ padding: '28px 26px' }}>
                        <div className="position-relative">
                            {/* ================= STEP 1: LINE MANAGER ================= */}
                            <div className="d-flex gap-3 gap-md-4 position-relative pb-4">
                                {/* Stepper Node & Vertical Connector Line */}
                                <div className="d-flex flex-column align-items-center" style={{ width: 42, minWidth: 42, paddingTop: '4px' }}>
                                    <div
                                        className="rounded-circle d-flex align-items-center justify-content-center fw-bold fs-13"
                                        style={{
                                            width: 38,
                                            height: 38,
                                            background: isLineManagerActive
                                                ? 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'
                                                : (isDark ? '#16203c' : '#f1f5f9'),
                                            color: isLineManagerActive ? '#ffffff' : (isDark ? '#94a3b8' : '#475569'),
                                            border: isLineManagerActive
                                                ? '2px solid #60a5fa'
                                                : (isDark ? '2px solid rgba(148, 163, 184, 0.3)' : '2px solid #94a3b8'),
                                            boxShadow: isLineManagerActive
                                                ? '0 0 16px rgba(59, 130, 246, 0.5)'
                                                : 'none',
                                            transition: 'all 0.25s ease',
                                            zIndex: 2,
                                        }}
                                    >
                                        {isLineManagerActive ? (
                                            <IconifyIcon icon="solar:user-check-bold" className="fs-18" />
                                        ) : (
                                            <span>1</span>
                                        )}
                                    </div>
                                    {/* Vertical Connector Line */}
                                    <div
                                        className="flex-grow-1 my-2"
                                        style={{
                                            width: 2,
                                            minHeight: 48,
                                            background: isLineManagerActive
                                                ? 'linear-gradient(to bottom, #3b82f6, rgba(148, 163, 184, 0.3))'
                                                : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1'),
                                            transition: 'all 0.25s ease',
                                        }}
                                    />
                                </div>

                                {/* Step 1 Card Content */}
                                <div className="flex-grow-1">
                                    <div
                                        className="rounded-3 border"
                                        style={{
                                            padding: '22px 24px',
                                            backgroundColor: isLineManagerActive
                                                ? (isDark ? 'rgba(30, 58, 138, 0.3)' : '#f0f7ff')
                                                : (isDark ? '#131d38' : '#ffffff'),
                                            borderColor: isLineManagerActive
                                                ? (isDark ? '#3b82f6' : '#93c5fd')
                                                : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0'),
                                            boxShadow: isLineManagerActive
                                                ? (isDark ? '0 4px 20px rgba(59, 130, 246, 0.15)' : '0 4px 16px rgba(59, 130, 246, 0.08)')
                                                : (isDark ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.03)'),
                                            transition: 'all 0.25s ease',
                                        }}
                                    >
                                        <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap">
                                            <div className="d-flex align-items-center gap-3">
                                                <div
                                                    className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                    style={{
                                                        width: 44,
                                                        height: 44,
                                                        background: isLineManagerActive
                                                            ? (isDark ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.15)')
                                                            : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9'),
                                                        color: isLineManagerActive ? (isDark ? '#60a5fa' : '#1d4ed8') : (isDark ? '#94a3b8' : '#475569'),
                                                    }}
                                                >
                                                    <IconifyIcon icon="solar:user-hand-up-bold" className="fs-22" />
                                                </div>
                                                <div>
                                                    <div className="fw-bold fs-14" style={{ color: isDark ? '#ffffff' : '#0f172a' }}>
                                                        Line Manager Approval
                                                    </div>
                                                    <div className="fs-12 mt-1" style={{ color: isDark ? '#cbd5e1' : '#334155', fontWeight: 500, lineHeight: 1.4 }}>
                                                        First level review & recommendation before reaching higher management
                                                    </div>
                                                </div>
                                            </div>

                                            <div
                                                className="d-flex align-items-center gap-3 ms-auto ms-sm-0 px-3 py-1.5 rounded-2 flex-shrink-0"
                                                style={{
                                                    cursor: readOnly ? 'default' : 'pointer',
                                                    backgroundColor: isLineManagerActive
                                                ? (isDark ? 'rgba(59, 130, 246, 0.15)' : '#dbeafe')
                                                : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                                            border: isLineManagerActive
                                                ? (isDark ? '1px solid rgba(59, 130, 246, 0.3)' : '1px solid #93c5fd')
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #cbd5e1'),
                                        }}
                                        onClick={() => handleToggle('is_line_manager_first_signatory', isLineManagerActive)}
                                    >
                                        <span
                                            className="fs-12 fw-bold user-select-none"
                                            style={{ color: isLineManagerActive ? (isDark ? '#60a5fa' : '#1d4ed8') : (isDark ? '#94a3b8' : '#475569') }}
                                        >
                                            {isLineManagerActive ? 'Included in Flow' : 'Disabled'}
                                        </span>
                                        <div className="form-check form-switch mb-0 p-0 d-flex align-items-center">
                                            <input
                                                type="checkbox"
                                                role="switch"
                                                id="workflow-line-manager-switch"
                                                checked={isLineManagerActive}
                                                onChange={(e) => {
                                                    e.stopPropagation();
                                                    handleToggle('is_line_manager_first_signatory', isLineManagerActive);
                                                }}
                                                disabled={readOnly}
                                                className="form-check-input m-0"
                                                style={{ width: '2.4em', height: '1.25em', cursor: 'pointer' }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Step 1 Skip Condition Widget */}
                                {isLineManagerActive && (
                                    <div
                                        className="rounded-3 border d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap"
                                        style={{
                                            marginTop: '16px',
                                            padding: '14px 18px',
                                            backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
                                            borderColor: isDark ? '#f59e0b' : '#f59e0b',
                                        }}
                                    >
                                        <div className="d-flex align-items-center gap-3">
                                            <div
                                                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    background: isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.25)',
                                                    color: isDark ? '#fbbf24' : '#b45309',
                                                }}
                                            >
                                                <IconifyIcon icon="solar:bell-bing-bold" className="fs-18" />
                                            </div>
                                            <div>
                                                <div className="fw-bold fs-13" style={{ color: isDark ? '#ffffff' : '#78350f' }}>
                                                    Skip if Line Manager is also a Signatory
                                                </div>
                                                <div className="fs-12 mt-0.5" style={{ color: isDark ? '#e2e8f0' : '#92400e', fontWeight: 500 }}>
                                                    Avoid redundant reviews when the line manager is already in the signatory list
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                            style={{
                                                gap: '8px',
                                                padding: '8px 16px',
                                                cursor: readOnly ? 'default' : 'pointer',
                                                backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : '#ffffff',
                                                border: isDark ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid #d97706',
                                                borderRadius: '6px',
                                                boxShadow: isDark ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.08)',
                                            }}
                                            onClick={() => handleToggle('skip_line_manager_if_in_signatory', skipLineManager)}
                                        >
                                            <input
                                                type="checkbox"
                                                id="workflow-skip-line-manager-chk"
                                                checked={skipLineManager}
                                                onChange={(e) => {
                                                    e.stopPropagation();
                                                    handleToggle('skip_line_manager_if_in_signatory', skipLineManager);
                                                }}
                                                disabled={readOnly}
                                                className="form-check-input m-0"
                                                style={{ cursor: 'pointer' }}
                                            />
                                            <span
                                                className="fs-12 fw-bold user-select-none"
                                                style={{ color: skipLineManager ? (isDark ? '#fbbf24' : '#b45309') : (isDark ? '#94a3b8' : '#475569') }}
                                            >
                                                {skipLineManager ? 'Skip Enabled' : 'Do Not Skip'}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ================= STEP 2: DEPARTMENT LEAD ================= */}
                    <div className="d-flex gap-3 gap-md-4 position-relative pb-4">
                        {/* Stepper Node & Vertical Connector Line */}
                        <div className="d-flex flex-column align-items-center" style={{ width: 42, minWidth: 42, paddingTop: '4px' }}>
                            <div
                                className="rounded-circle d-flex align-items-center justify-content-center fw-bold fs-13"
                                style={{
                                    width: 38,
                                    height: 38,
                                    background: isDeptLeadActive
                                        ? 'linear-gradient(135deg, #10b981 0%, #047857 100%)'
                                        : (isDark ? '#16203c' : '#f1f5f9'),
                                    color: isDeptLeadActive ? '#ffffff' : (isDark ? '#94a3b8' : '#475569'),
                                    border: isDeptLeadActive
                                        ? '2px solid #34d399'
                                        : (isDark ? '2px solid rgba(148, 163, 184, 0.3)' : '2px solid #94a3b8'),
                                    boxShadow: isDeptLeadActive
                                        ? '0 0 16px rgba(16, 185, 129, 0.5)'
                                        : 'none',
                                    transition: 'all 0.25s ease',
                                    zIndex: 2,
                                }}
                            >
                                {isDeptLeadActive ? (
                                    <IconifyIcon icon="solar:users-group-two-rounded-bold" className="fs-18" />
                                ) : (
                                    <span>2</span>
                                )}
                            </div>
                            {/* Vertical Connector Line */}
                            <div
                                className="flex-grow-1 my-2"
                                style={{
                                    width: 2,
                                    minHeight: 48,
                                    background: isDeptLeadActive
                                        ? 'linear-gradient(to bottom, #10b981, rgba(148, 163, 184, 0.3))'
                                        : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#cbd5e1'),
                                    transition: 'all 0.25s ease',
                                }}
                            />
                        </div>

                        {/* Step 2 Card Content */}
                        <div className="flex-grow-1">
                            <div
                                className="rounded-3 border"
                                style={{
                                    padding: '22px 24px',
                                    backgroundColor: isDeptLeadActive
                                        ? (isDark ? 'rgba(6, 78, 59, 0.3)' : '#f0fdf4')
                                        : (isDark ? '#131d38' : '#ffffff'),
                                    borderColor: isDeptLeadActive
                                        ? (isDark ? '#10b981' : '#86efac')
                                        : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0'),
                                    boxShadow: isDeptLeadActive
                                        ? (isDark ? '0 4px 20px rgba(16, 185, 129, 0.15)' : '0 4px 16px rgba(16, 185, 129, 0.08)')
                                        : (isDark ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.03)'),
                                    transition: 'all 0.25s ease',
                                }}
                            >
                                <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap">
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{
                                                width: 44,
                                                height: 44,
                                                background: isDeptLeadActive
                                                    ? (isDark ? 'rgba(16, 185, 129, 0.3)' : 'rgba(16, 185, 129, 0.15)')
                                                    : (isDark ? 'rgba(255, 255, 255, 0.08)' : '#f1f5f9'),
                                                color: isDeptLeadActive ? (isDark ? '#34d399' : '#15803d') : (isDark ? '#94a3b8' : '#475569'),
                                            }}
                                        >
                                            <IconifyIcon icon="solar:buildings-2-bold" className="fs-22" />
                                        </div>
                                        <div>
                                            <div className="fw-bold fs-14" style={{ color: isDark ? '#ffffff' : '#0f172a' }}>
                                                Department Lead Approval
                                            </div>
                                            <div className="fs-12 mt-1" style={{ color: isDark ? '#cbd5e1' : '#334155', fontWeight: 500, lineHeight: 1.4 }}>
                                                Second level review & department head recommendation
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className="d-flex align-items-center gap-3 ms-auto ms-sm-0 px-3 py-1.5 rounded-2 flex-shrink-0"
                                        style={{
                                            cursor: readOnly ? 'default' : 'pointer',
                                            backgroundColor: isDeptLeadActive
                                                ? (isDark ? 'rgba(16, 185, 129, 0.15)' : '#dcfce7')
                                                : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc'),
                                            border: isDeptLeadActive
                                                ? (isDark ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid #86efac')
                                                : (isDark ? '1px solid rgba(255, 255, 255, 0.06)' : '1px solid #cbd5e1'),
                                        }}
                                        onClick={() => handleToggle('is_department_lead_first_signatory', isDeptLeadActive)}
                                    >
                                        <span
                                            className="fs-12 fw-bold user-select-none"
                                            style={{ color: isDeptLeadActive ? (isDark ? '#34d399' : '#15803d') : (isDark ? '#94a3b8' : '#475569') }}
                                        >
                                            {isDeptLeadActive ? 'Included in Flow' : 'Disabled'}
                                        </span>
                                        <div className="form-check form-switch mb-0 p-0 d-flex align-items-center">
                                            <input
                                                type="checkbox"
                                                role="switch"
                                                id="workflow-dept-lead-switch"
                                                checked={isDeptLeadActive}
                                                onChange={(e) => {
                                                    e.stopPropagation();
                                                    handleToggle('is_department_lead_first_signatory', isDeptLeadActive);
                                                }}
                                                disabled={readOnly}
                                                className="form-check-input m-0"
                                                style={{ width: '2.4em', height: '1.25em', cursor: 'pointer' }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Step 2 Skip Condition Widget */}
                                {isDeptLeadActive && (
                                    <div
                                        className="rounded-3 border d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap"
                                        style={{
                                            marginTop: '16px',
                                            padding: '14px 18px',
                                            backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#fffbeb',
                                            borderColor: isDark ? '#f59e0b' : '#f59e0b',
                                        }}
                                    >
                                        <div className="d-flex align-items-center gap-3">
                                            <div
                                                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    background: isDark ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.25)',
                                                    color: isDark ? '#fbbf24' : '#b45309',
                                                }}
                                            >
                                                <IconifyIcon icon="solar:bell-bing-bold" className="fs-18" />
                                            </div>
                                            <div>
                                                <div className="fw-bold fs-13" style={{ color: isDark ? '#ffffff' : '#78350f' }}>
                                                    Skip if Department Lead is also a Signatory
                                                </div>
                                                <div className="fs-12 mt-0.5" style={{ color: isDark ? '#e2e8f0' : '#92400e', fontWeight: 500 }}>
                                                    Avoid redundant reviews when the department head is in the signatory list
                                                </div>
                                            </div>
                                        </div>

                                        <div
                                            className="d-flex align-items-center flex-shrink-0 ms-auto ms-sm-0"
                                            style={{
                                                gap: '8px',
                                                padding: '8px 16px',
                                                cursor: readOnly ? 'default' : 'pointer',
                                                backgroundColor: isDark ? 'rgba(0, 0, 0, 0.35)' : '#ffffff',
                                                border: isDark ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid #d97706',
                                                borderRadius: '6px',
                                                boxShadow: isDark ? 'none' : '0 1px 3px rgba(0, 0, 0, 0.08)',
                                            }}
                                            onClick={() => handleToggle('skip_department_lead_if_in_signatory', skipDeptLead)}
                                        >
                                            <input
                                                type="checkbox"
                                                id="workflow-skip-dept-lead-chk"
                                                checked={skipDeptLead}
                                                onChange={(e) => {
                                                    e.stopPropagation();
                                                    handleToggle('skip_department_lead_if_in_signatory', skipDeptLead);
                                                }}
                                                disabled={readOnly}
                                                className="form-check-input m-0"
                                                style={{ cursor: 'pointer' }}
                                            />
                                            <span
                                                className="fs-12 fw-bold user-select-none"
                                                style={{ color: skipDeptLead ? (isDark ? '#fbbf24' : '#b45309') : (isDark ? '#94a3b8' : '#475569') }}
                                            >
                                                {skipDeptLead ? 'Skip Enabled' : 'Do Not Skip'}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* ================= STEP 3: DESIGNATED SIGNATORIES ================= */}
                    <div className="d-flex gap-3 gap-md-4 position-relative">
                        {/* Stepper Node */}
                        <div className="d-flex flex-column align-items-center" style={{ width: 42, minWidth: 42, paddingTop: '4px' }}>
                            <div
                                className="rounded-circle d-flex align-items-center justify-content-center fw-bold fs-13"
                                style={{
                                    width: 38,
                                    height: 38,
                                    background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                                    color: '#ffffff',
                                    border: '2px solid #22d3ee',
                                    boxShadow: isDark ? '0 0 16px rgba(6, 182, 212, 0.5)' : '0 2px 10px rgba(6, 182, 212, 0.3)',
                                    zIndex: 2,
                                }}
                            >
                                <IconifyIcon icon="solar:pen-new-square-bold" className="fs-18" />
                            </div>
                        </div>

                        {/* Step 3 Card Content */}
                        <div className="flex-grow-1">
                            <div
                                className="rounded-3 border"
                                style={{
                                    padding: '22px 24px',
                                    backgroundColor: isDark ? 'rgba(8, 51, 68, 0.4)' : '#f0fdfa',
                                    borderColor: isDark ? '#06b6d4' : '#5eead4',
                                    boxShadow: isDark ? '0 4px 20px rgba(6, 182, 212, 0.15)' : '0 4px 16px rgba(6, 182, 212, 0.06)',
                                    transition: 'all 0.25s ease',
                                }}
                            >
                                <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap flex-sm-nowrap">
                                    <div className="d-flex align-items-center gap-3">
                                        <div
                                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                                            style={{
                                                width: 44,
                                                height: 44,
                                                background: isDark ? 'rgba(6, 182, 212, 0.3)' : 'rgba(6, 182, 212, 0.15)',
                                                color: isDark ? '#22d3ee' : '#0f766e',
                                            }}
                                        >
                                            <IconifyIcon icon="solar:check-circle-bold" className="fs-22" />
                                        </div>
                                        <div>
                                            <div className="d-flex align-items-center flex-wrap" style={{ gap: '10px' }}>
                                                <span
                                                    className="fw-bold fs-14"
                                                    style={{ color: isDark ? '#ffffff' : '#0f172a', letterSpacing: '0.01em' }}
                                                >
                                                    Signatories Final Sanction
                                                </span>
                                                <span
                                                    className="badge rounded-pill fw-bold text-uppercase fs-10 px-2.5 py-1 ms-1"
                                                    style={{
                                                        backgroundColor: isDark ? 'rgba(34, 211, 238, 0.18)' : '#ccfbf1',
                                                        color: isDark ? '#22d3ee' : '#0f766e',
                                                        border: isDark ? '1px solid rgba(34, 211, 238, 0.45)' : '1px solid #2dd4bf',
                                                        letterSpacing: '0.05em',
                                                    }}
                                                >
                                                    MANDATORY
                                                </span>
                                            </div>
                                            <div className="fs-12 mt-1" style={{ color: isDark ? '#cbd5e1' : '#334155', fontWeight: 500, lineHeight: 1.4 }}>
                                                Final approval will be executed by designated company signatories configured in HRM
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className="d-flex align-items-center px-3 py-1.5 rounded-2 flex-shrink-0 ms-auto ms-sm-0"
                                        style={{
                                            gap: '8px',
                                            backgroundColor: isDark ? 'rgba(34, 211, 238, 0.12)' : '#e0f2fe',
                                            color: isDark ? '#38bdf8' : '#0369a1',
                                            border: isDark ? '1px solid rgba(34, 211, 238, 0.25)' : '1px solid #7dd3fc',
                                            fontSize: '12px',
                                            fontWeight: 700,
                                        }}
                                    >
                                        <IconifyIcon icon="solar:lock-keyhole-minimalistic-bold" className="fs-15 me-1" />
                                        <span>Always Enforced</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ================= FLOW SUMMARY BANNER ================= */}
                <div
                    className="mt-4 rounded-3 border"
                    style={{
                        padding: '20px 24px',
                        borderColor: isDark ? '#10b981' : '#cbd5e1',
                        background: isDark
                            ? 'linear-gradient(135deg, rgba(6, 78, 59, 0.4) 0%, rgba(8, 51, 68, 0.3) 100%)'
                            : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
                        boxShadow: isDark ? '0 4px 20px rgba(16, 185, 129, 0.1)' : '0 2px 10px rgba(0, 0, 0, 0.04)',
                    }}
                >
                    <div
                        className="d-flex align-items-center justify-content-between gap-3 flex-wrap"
                        style={{ marginBottom: '18px' }}
                    >
                        <div className="d-flex align-items-center gap-2" style={{ color: isDark ? '#34d399' : '#047857' }}>
                            <IconifyIcon icon="solar:diagram-up-bold" className="fs-18 flex-shrink-0" />
                            <span className="fs-13 fw-bold">Live Approval Flow Hierarchy</span>
                        </div>
                        <span className="fs-11 font-monospace" style={{ color: isDark ? '#94a3b8' : '#475569', fontWeight: 600 }}>
                            Sequential Routing
                        </span>
                    </div>

                    <div
                        className="d-flex flex-wrap align-items-center"
                        style={{ gap: '14px 10px', paddingTop: '4px', paddingBottom: '4px' }}
                    >
                        {/* 1. Employee Request */}
                        <div
                            className="px-3 py-2 rounded-2 fw-bold text-white fs-12 d-inline-flex align-items-center shadow-sm"
                            style={{ background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)' }}
                        >
                            <IconifyIcon icon="solar:user-bold" className="fs-15 me-2" />
                            <span>Employee Request</span>
                        </div>

                        <IconifyIcon
                            icon="solar:alt-arrow-right-linear"
                            className="fs-16 mx-1"
                            style={{ color: isDark ? '#94a3b8' : '#475569' }}
                        />

                        {/* 2. Line Manager (if active) */}
                        {isLineManagerActive && (
                            <>
                                <div
                                    className="px-3 py-2 rounded-2 fw-bold text-white fs-12 d-inline-flex align-items-center shadow-sm"
                                    style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)' }}
                                >
                                    <IconifyIcon icon="solar:user-hand-up-bold" className="fs-15 me-2" />
                                    <span>Line Manager</span>
                                    {skipLineManager && (
                                        <span
                                            className="ms-2 fw-bold d-inline-flex align-items-center"
                                            style={{
                                                padding: '3px 8px',
                                                backgroundColor: '#fef08a',
                                                color: '#713f12',
                                                border: '1px solid #eab308',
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
                                    className="fs-16 mx-1"
                                    style={{ color: isDark ? '#94a3b8' : '#475569' }}
                                />
                            </>
                        )}

                        {/* 3. Department Lead (if active) */}
                        {isDeptLeadActive && (
                            <>
                                <div
                                    className="px-3 py-2 rounded-2 fw-bold text-white fs-12 d-inline-flex align-items-center shadow-sm"
                                    style={{ background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)' }}
                                >
                                    <IconifyIcon icon="solar:buildings-2-bold" className="fs-15 me-2" />
                                    <span>Department Lead</span>
                                    {skipDeptLead && (
                                        <span
                                            className="ms-2 fw-bold d-inline-flex align-items-center"
                                            style={{
                                                padding: '3px 8px',
                                                backgroundColor: '#fef08a',
                                                color: '#713f12',
                                                border: '1px solid #eab308',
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
                                    className="fs-16 mx-1"
                                    style={{ color: isDark ? '#94a3b8' : '#475569' }}
                                />
                            </>
                        )}

                        {/* 4. Signatories */}
                        <div
                            className="px-3 py-2 rounded-2 fw-bold text-white fs-12 d-inline-flex align-items-center shadow-sm"
                            style={{ background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)' }}
                        >
                            <IconifyIcon icon="solar:pen-new-square-bold" className="fs-15 me-2" />
                            <span>Signatories</span>
                        </div>

                        <IconifyIcon
                            icon="solar:alt-arrow-right-linear"
                            className="fs-16 mx-1"
                            style={{ color: isDark ? '#94a3b8' : '#475569' }}
                        />

                        {/* 5. Approved */}
                        <div
                            className="px-3 py-2 rounded-2 fw-bold text-white fs-12 d-inline-flex align-items-center shadow-sm"
                            style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                        >
                            <IconifyIcon icon="solar:check-circle-bold" className="fs-16 me-2" />
                            <span>Approved</span>
                        </div>
                    </div>
                </div>
                    </div>
                </div>
            </Collapse>
        </div>
    );
};

export default ApprovalWorkflowConfig;
