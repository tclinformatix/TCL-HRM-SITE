'use client';

import React, { useMemo, useState } from 'react';
import { Form, Badge } from 'react-bootstrap';
import { IconifyIcon } from '@/core';

/**
 * Column picker for the custom employee export.
 *
 * `groups` comes from the backend (`export_custom_columns.groups`):
 *   [{ key, label, columns: [{ key, label }] }]
 * Selected keys are kept in click order, which is the column order in the
 * exported file.
 */
const CustomColumnPicker = ({
    groups = [],
    fixedColumns = [],
    maxColumns = 10,
    selected = [],
    onChange,
}) => {
    const [search, setSearch] = useState('');

    const labelByKey = useMemo(() => {
        const map = {};
        groups.forEach((group) => {
            group.columns.forEach((column) => {
                map[column.key] = { label: column.label, group: group.label.replace(/^Employee /, '') };
            });
        });
        return map;
    }, [groups]);

    const filteredGroups = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return groups;
        return groups
            .map((group) => (
                group.label.toLowerCase().includes(q)
                    ? group
                    : { ...group, columns: group.columns.filter((c) => c.label.toLowerCase().includes(q)) }
            ))
            .filter((group) => group.columns.length > 0);
    }, [groups, search]);

    const selectedSet = useMemo(() => new Set(selected), [selected]);
    const limitReached = selected.length >= maxColumns;

    const toggle = (key) => {
        if (selectedSet.has(key)) {
            onChange(selected.filter((k) => k !== key));
        } else if (!limitReached) {
            onChange([...selected, key]);
        }
    };

    return (
        <Form.Group className="custom-column-picker">
            <div className="d-flex align-items-center justify-content-between mb-1">
                <Form.Label className="fw-semibold text-body fs-13 mb-0">
                    Columns <span className="text-danger">*</span>
                </Form.Label>
                <Badge
                    bg={limitReached ? 'warning-subtle' : 'primary-subtle'}
                    className={`border px-2 py-1 fs-11 ${limitReached ? 'text-warning border-warning-subtle' : 'text-primary border-primary-subtle'}`}
                >
                    {selected.length} / {maxColumns} selected
                </Badge>
            </div>

            {/* Selected columns, in export order */}
            <div className="border rounded-3 p-2 mb-2">
                <div className="d-flex flex-wrap gap-2 align-items-center">
                    {fixedColumns.map((label) => (
                        <span key={label} className="badge bg-body-tertiary text-secondary border fs-11 fw-semibold px-2 py-1" title="Always included">
                            <IconifyIcon icon="solar:lock-keyhole-minimalistic-broken" className="me-1 align-middle" />
                            {label}
                        </span>
                    ))}
                    {selected.map((key, index) => (
                        <span key={key} className="selection-pill-custom" title={labelByKey[key]?.group}>
                            <span className="me-1 opacity-75">{index + 1}.</span>
                            <span className="text-truncate" style={{ maxWidth: '180px' }}>
                                {labelByKey[key]?.label || key}
                            </span>
                            <span
                                role="button"
                                className="d-flex align-items-center ms-1 hover-text-danger"
                                onClick={() => toggle(key)}
                            >
                                <IconifyIcon icon="solar:close-circle-broken" className="fs-14" />
                            </span>
                        </span>
                    ))}
                    {selected.length === 0 && (
                        <span className="text-muted fs-12">Pick columns below — they appear in the order you select them.</span>
                    )}
                    {selected.length > 0 && (
                        <button type="button" className="btn-link-action ms-auto" onClick={() => onChange([])}>
                            Clear all
                        </button>
                    )}
                </div>
            </div>

            <div className="search-box-wrapper mb-2">
                <IconifyIcon icon="solar:magnifer-broken" className="search-box-icon text-muted" />
                <Form.Control
                    className="search-box-input"
                    placeholder="Search columns (e.g. Bank Name, Blood Group)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                    <button type="button" className="search-box-clear" onClick={() => setSearch('')}>
                        <IconifyIcon icon="solar:close-circle-broken" className="fs-16" />
                    </button>
                )}
            </div>

            <div className="scrollable-list-container custom-scrollable-container" style={{ maxHeight: '320px', overflowY: 'auto' }}>
                {filteredGroups.length === 0 ? (
                    <div className="text-muted text-center py-4 fs-12">No columns match your search</div>
                ) : (
                    filteredGroups.map((group) => {
                        const pickedInGroup = group.columns.filter((c) => selectedSet.has(c.key)).length;
                        return (
                            <div key={group.key} className="mb-3">
                                <div className="group-header d-flex align-items-center justify-content-between">
                                    <span className="group-title">{group.label}</span>
                                    {pickedInGroup > 0 && (
                                        <span className="badge bg-primary-subtle text-primary rounded-pill fs-10 px-2">
                                            {pickedInGroup}
                                        </span>
                                    )}
                                </div>
                                <div className="checkbox-list-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
                                    {group.columns.map((column) => {
                                        const isSelected = selectedSet.has(column.key);
                                        const isDisabled = !isSelected && limitReached;
                                        return (
                                            <div
                                                key={column.key}
                                                onClick={() => !isDisabled && toggle(column.key)}
                                                className={`list-item-interactive ${isSelected ? 'item-selected' : ''}`}
                                                style={{
                                                    padding: '8px 12px',
                                                    cursor: isDisabled ? 'not-allowed' : 'pointer',
                                                    opacity: isDisabled ? 0.5 : 1,
                                                }}
                                                title={isDisabled ? `You can select up to ${maxColumns} columns` : undefined}
                                            >
                                                <div className="d-flex align-items-center gap-2 overflow-hidden w-100">
                                                    {isSelected ? (
                                                        <IconifyIcon icon="solar:check-square-bold" className="text-primary fs-18 flex-shrink-0" />
                                                    ) : (
                                                        <div className="checkbox-outline-custom flex-shrink-0" />
                                                    )}
                                                    <span className={`fs-13 fw-semibold text-truncate user-select-none ${isSelected ? 'text-primary' : 'text-body'}`}>
                                                        {column.label}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
            <Form.Text className="text-muted fs-11 mt-1 d-block">
                The report is laid out in landscape, so up to {maxColumns} columns fit alongside {fixedColumns.join(', ')}.
            </Form.Text>

            <style jsx global>{`
                .custom-column-picker .search-box-wrapper {
                    position: relative;
                    display: flex;
                    align-items: center;
                    width: 100%;
                }
                .custom-column-picker .search-box-icon {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    font-size: 16px;
                    color: #94a3b8 !important;
                    pointer-events: none;
                    z-index: 5;
                }
                .custom-column-picker .search-box-input {
                    padding-left: 36px !important;
                    padding-right: 36px !important;
                    height: 38px !important;
                    border-radius: 8px !important;
                    border: 1px solid #e2e8f0 !important;
                    background-color: #f8fafc !important;
                    color: #1e293b !important;
                    font-size: 13px !important;
                    transition: all 0.2s ease-in-out !important;
                    box-shadow: none !important;
                }
                .custom-column-picker .search-box-input:focus {
                    background-color: #fff !important;
                    border-color: var(--bs-primary) !important;
                    box-shadow: 0 0 0 3px rgba(var(--bs-primary-rgb), 0.12) !important;
                }
                .custom-column-picker .search-box-clear {
                    position: absolute;
                    right: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    background: none;
                    border: none;
                    color: #94a3b8;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 4px;
                    border-radius: 50%;
                    transition: all 0.15s ease;
                    z-index: 5;
                }
                .custom-column-picker .search-box-clear:hover {
                    color: #64748b;
                    background-color: #f1f5f9;
                }
                .custom-column-picker .scrollable-list-container {
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 8px !important;
                    padding: 12px !important;
                    background-color: #f8fafc !important;
                    box-shadow: inset 0 1px 2px 0 rgba(0, 0, 0, 0.04) !important;
                    scrollbar-width: thin;
                    scrollbar-color: #cbd5e1 #f8fafc;
                }
                .custom-column-picker .checkbox-list-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                    gap: 8px;
                }
                .custom-column-picker .group-header {
                    padding: 4px 4px 6px 4px;
                    margin-bottom: 6px;
                    border-bottom: 1px solid #f1f5f9;
                }
                .custom-column-picker .group-title {
                    font-size: 10.5px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    color: #64748b;
                    display: flex;
                    align-items: center;
                }
                .custom-column-picker .btn-link-action {
                    background: none;
                    border: none;
                    padding: 0;
                    font-size: 10px;
                    font-weight: 700;
                    color: var(--bs-danger);
                    text-transform: uppercase;
                    letter-spacing: 0.05em;
                    transition: color 0.15s ease;
                }
                .custom-column-picker .btn-link-action:hover {
                    color: #b91c1c;
                    text-decoration: underline;
                }
                .custom-column-picker .list-item-interactive {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 8px 12px;
                    border-radius: 8px;
                    background-color: #ffffff;
                    border: 1px solid #e2e8f0;
                    border-left: 3px solid transparent;
                    transition: all 0.15s ease-in-out;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.04);
                }
                .custom-column-picker .list-item-interactive:hover {
                    background-color: #ffffff;
                    border-color: #cbd5e1;
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.04);
                    transform: translateY(-1px);
                }
                .custom-column-picker .list-item-interactive.item-selected {
                    background-color: rgba(var(--bs-primary-rgb), 0.03);
                    border-color: rgba(var(--bs-primary-rgb), 0.2);
                    border-left-color: var(--bs-primary);
                    box-shadow: 0 2px 4px 0 rgba(var(--bs-primary-rgb), 0.04);
                }
                .custom-column-picker .checkbox-outline-custom {
                    width: 18px;
                    height: 18px;
                    border: 1.5px solid #cbd5e1;
                    border-radius: 4px;
                    background-color: #fff;
                    transition: all 0.2s ease-in-out;
                }
                .custom-column-picker .list-item-interactive:hover .checkbox-outline-custom {
                    border-color: var(--bs-primary);
                    background-color: rgba(var(--bs-primary-rgb), 0.02);
                }
                .custom-column-picker .selection-pill-custom {
                    display: inline-flex;
                    align-items: center;
                    background-color: rgba(96, 75, 235, 0.08) !important;
                    border: 1px solid rgba(96, 75, 235, 0.25) !important;
                    border-radius: 9999px;
                    padding: 4px 10px;
                    font-size: 11.5px;
                    font-weight: 600;
                    line-height: 1.2;
                    max-height: 28px;
                    transition: all 0.15s ease-in-out;
                }
                .custom-column-picker .selection-pill-custom,
                .custom-column-picker .selection-pill-custom span {
                    color: #604beb !important;
                }
                .custom-column-picker .selection-pill-custom:hover {
                    background-color: rgba(96, 75, 235, 0.15) !important;
                    border-color: rgba(96, 75, 235, 0.4) !important;
                }
                .custom-column-picker .custom-scrollable-container::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }
                .custom-column-picker .custom-scrollable-container::-webkit-scrollbar-track {
                    background: #f8fafc;
                    border-radius: 4px;
                }
                .custom-column-picker .custom-scrollable-container::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 4px;
                }
                html[data-bs-theme='dark'] .custom-column-picker .scrollable-list-container {
                    border: 1px solid var(--bs-border-color) !important;
                    background-color: var(--bs-body-bg) !important;
                    scrollbar-color: #475569 var(--bs-body-bg);
                }
                html[data-bs-theme='dark'] .custom-column-picker .list-item-interactive {
                    background-color: var(--bs-card-bg) !important;
                    border-color: var(--bs-border-color) !important;
                    color: var(--bs-body-color) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .list-item-interactive.item-selected {
                    background-color: rgba(var(--bs-primary-rgb), 0.12) !important;
                    border-color: rgba(var(--bs-primary-rgb), 0.3) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .checkbox-outline-custom {
                    border-color: #475569 !important;
                    background-color: var(--bs-body-bg) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .search-box-input {
                    background-color: var(--bs-body-bg) !important;
                    border-color: var(--bs-border-color) !important;
                    color: var(--bs-body-color) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .group-header {
                    border-bottom-color: var(--bs-border-color);
                }
                html[data-bs-theme='dark'] .custom-column-picker .selection-pill-custom {
                    background-color: rgba(96, 165, 250, 0.15) !important;
                    border-color: rgba(96, 165, 250, 0.35) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .selection-pill-custom,
                html[data-bs-theme='dark'] .custom-column-picker .selection-pill-custom span {
                    color: #60a5fa !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .custom-scrollable-container::-webkit-scrollbar-track {
                    background: var(--bs-body-bg) !important;
                }
                html[data-bs-theme='dark'] .custom-column-picker .custom-scrollable-container::-webkit-scrollbar-thumb {
                    background: #475569;
                }
            `}</style>
        </Form.Group>
    );
};

export default CustomColumnPicker;
